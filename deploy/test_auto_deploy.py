import pathlib
import tempfile
import unittest
from unittest.mock import patch

import auto_deploy


class DeployTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.state_patch = patch.object(auto_deploy, 'STATE', pathlib.Path(self.temp.name) / 'state')
        self.state_patch.start()
        self.addCleanup(self.state_patch.stop)
        self.commands = []

    def docker(self, *args, **kwargs):
        self.commands.append(args)
        if args[:2] == ('docker', 'inspect'):
            return 'true'
        if args[:2] == ('docker', 'run') and 'portfolio-ui' in args:
            raise RuntimeError('simulated UI startup failure')
        return ''

    def test_failed_replacement_restores_both_old_containers(self):
        with patch.object(auto_deploy, 'command', side_effect=self.docker), \
             patch.object(auto_deploy, 'wait_url'):
            with self.assertRaises(RuntimeError):
                auto_deploy.deploy({'server': 'server-image', 'ui': 'ui-image'}, 'a' * 40)
        self.assertIn(('docker', 'rm', '-f', 'portfolio-server'), self.commands)
        self.assertIn(('docker', 'start', 'portfolio-server'), self.commands)
        self.assertIn(('docker', 'start', 'portfolio-ui'), self.commands)
        self.assertFalse(auto_deploy.STATE.exists())

    def test_latest_failed_workflow_does_not_use_older_success(self):
        sha = 'a' * 40
        runs = {'workflow_runs': [
            {'head_sha': sha, 'status': 'completed', 'conclusion': 'failure'},
            {'head_sha': sha, 'status': 'completed', 'conclusion': 'success'},
        ]}
        with patch.object(auto_deploy, 'api', return_value=runs):
            self.assertFalse(auto_deploy.workflow_succeeded('deploy.yml', sha))

    def test_stale_commit_is_not_deployed(self):
        with patch.object(auto_deploy, 'branch_sha', side_effect=['a' * 40, 'b' * 40]), \
             patch.object(auto_deploy, 'workflow_succeeded', return_value=True), \
             patch.object(auto_deploy.ENV_FILE.__class__, 'is_file', return_value=True), \
             patch.object(auto_deploy, 'verify_image', return_value='image'), \
             patch.object(auto_deploy, 'preflight'), \
             patch.object(auto_deploy, 'deploy') as deploy:
            auto_deploy.main()
            deploy.assert_not_called()


if __name__ == '__main__':
    unittest.main()
