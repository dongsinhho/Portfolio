"""Read-only compatibility and payload check for a running blog API.

Usage: python server/tests/check_blog_api.py http://127.0.0.1:3000
"""
import json
import sys
import time
import urllib.request

base = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000').rstrip('/')


def get(path):
    started = time.perf_counter()
    with urllib.request.urlopen(base + path, timeout=30) as response:
        payload = response.read()
    return json.loads(payload), len(payload), time.perf_counter() - started


def categories(post):
    return sorted((item['id'], item['name']) for item in post.get('categories', []))


summary, summary_bytes, summary_seconds = get('/api/blog/summary')
full, full_bytes, full_seconds = get('/api/blog')
summaries = summary.get('data') or []
full_posts = full.get('data') or []
by_id = {post['id']: post for post in full_posts}
assert len(by_id) == len(full_posts) == len(summaries), 'Summary count does not match full list'
for item in summaries:
    assert 'content' not in item, 'Summary includes full content'
    assert item['id'] in by_id, 'Summary has an unknown post ID'
    original = by_id[item['id']]
    content = (original.get('content') or '').strip()
    empty_content = {'', '<p>Content is not available yet.</p>', '<p>&nbsp;</p>', '<p><br></p>', '<p></p>'}
    assert item['hasContent'] == (content not in empty_content), 'Content availability does not match post content'
    for field in ('title', 'description', 'slug', 'createdAt', 'updatedAt'):
        assert item[field] == original[field], f'Summary field mismatch: {field}'
    assert categories(item) == categories(original), 'Summary categories do not match'
    assert all('blogs' not in category for category in original.get('categories', [])), 'Recursive category back reference present'
    detail, _, _ = get('/api/blog/' + item['id'])
    assert detail['data']['content'] == original['content'], 'Detail content differs from full list'
    assert categories(detail['data']) == categories(original), 'Detail categories differ'
print(f'{len(summaries)} posts: summary {summary_bytes} bytes in {summary_seconds:.3f}s; full list {full_bytes} bytes in {full_seconds:.3f}s; details match')
