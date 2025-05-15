import React, { useState, useEffect } from 'react';
import axiosService, { getBaseURL } from '../../helpers/axios';

interface AITool {
  id: string;
  name: string;
  description: string;
  categories: string[];
  rating: number;
  image_url: string;
  link: string;
  features: string[];
  is_favorite: boolean;
}

const AiToolList: React.FC = () => {
  const [aiTools, setAiTools] = useState<AITool[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    axiosService
      .get<AITool[]>(`${getBaseURL()}/ai/models/`)
      .then(resp => {
        setAiTools(resp.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError('Failed to load AI tools.');
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading tools…</p>;
  if (error)   return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div>
      {aiTools.map(tool => (
        <div key={tool.id}>
          <h3>{tool.name} ({tool.rating} ⭐)</h3>
          <p>{tool.description}</p>
          <p><em>Categories:</em> {tool.categories.join(', ')}</p>
          <a href={tool.link}>Open</a>
        </div>
      ))}
    </div>
  );
};

export default AiToolList;

