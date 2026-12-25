import React, { useState } from 'react'
import '../../styles/pages-style/projects-page.component.css'
import projects_data from '../../mock-data/projects-data'
import LinkRef from '../atoms/link-ref'

const Projects = () => {
    const [technology, setTechnology] = useState('All');
    const technologies = [...new Set(projects_data.flatMap(project => project.tags || []))].sort();
    const visibleProjects = technology === 'All' ? projects_data : projects_data.filter(project => project.tags?.includes(technology));
    return (
        <div className='container'>
            <div className='page-title'>
                <h1>Projects</h1>
                <p className="projects-intro">Selected projects in software, infrastructure, and experimentation.</p>
            </div>
            <label className="project-filter">Filter by technology
                <select value={technology} onChange={event => setTechnology(event.target.value)}>
                    <option value="All">All technologies</option>
                    {technologies.map(tag => <option key={tag} value={tag}>{tag}</option>)}
                </select>
            </label>
            <div className="project-list">
                {visibleProjects.map(project => (
                    <article className="project-item" key={project.id}>
                        <h2>{project.title}</h2>
                        <p>{project.description}</p>
                        {project.tags?.length > 0 && <ul className="project-tags" aria-label={`Technologies used in ${project.title}`}>{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
                        {project.media && project.media.length > 0 && (
                            <div className="project-media">
                                {project.media.map((m, i) => (
                                    m.type === 'image' ? (
                                        <img key={i} src={m.src} alt={project.title + ' demo'} loading="lazy" style={{maxWidth:'100%',marginBottom:'8px'}} />
                                    ) : m.type === 'video' ? (
                                        <video key={i} src={m.src} controls preload="metadata" style={{maxWidth:'100%',marginBottom:'8px'}} />
                                    ) : null
                                ))}
                            </div>
                        )}
                        {/* Render all project links if available, else fallback to old link */}
                        {project.links && project.links.length > 0 ? (
                            <div className="project-links">
                                {project.links.map((l, idx) => (
                                    <React.Fragment key={idx}>
                                        {idx > 0 && <span className="project-link-sep">|</span>}
                                        <LinkRef text={l.label} link={l.url} target="_blank" rel="noopener noreferrer" className="project-link-btn" />
                                    </React.Fragment>
                                ))}
                            </div>
                        ) : project.link ? (
                            <LinkRef text="View Project" link={project.link} target="_blank" rel="noopener noreferrer" className="project-link-btn" />
                        ) : null}
                    </article>
                ))}
            </div>
        </div>
    )
}

export default Projects
