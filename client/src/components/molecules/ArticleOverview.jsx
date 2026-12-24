const diagrams = {
    'captive-portal': {
        title: 'Captive portal at a glance',
        description: 'A simplified view of the access flow described in this article.',
        steps: ['Connect to network', 'Connectivity check', 'Portal sign-in or terms', 'Network access'],
    },
    'wfp-in-windows-part-1': {
        title: 'WFP building blocks',
        description: 'The main components introduced in this article.',
        steps: ['Filtering layers', 'Filters and rules', 'Filtering engine', 'Callout drivers'],
    },
    'wfp-in-windows-part-2': {
        title: 'WFP building blocks',
        description: 'A high-level view of the components discussed below.',
        steps: ['Filtering layers', 'Filters and rules', 'Filtering engine', 'Callout drivers'],
    },
};

const ArticleOverview = ({ slug }) => {
    const diagram = diagrams[slug];
    if (!diagram) return null;
    return <figure className="article-overview" aria-label={diagram.title}>
        <figcaption><strong>{diagram.title}</strong><span>{diagram.description}</span></figcaption>
        <div className="article-overview-steps">{diagram.steps.map((step, index) => <div className="article-overview-step" key={step}><span className="article-overview-number">{String(index + 1).padStart(2, '0')}</span><span>{step}</span></div>)}</div>
    </figure>;
};
export default ArticleOverview;
