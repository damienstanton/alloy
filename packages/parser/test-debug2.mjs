import { parseComponents } from './dist/index.js';

const source = `
const Card = () => (
  <div className="card">
    <h2>Title</h2>
    <p>Content</p>
  </div>
);
`;

const result = parseComponents(source);
console.log('Result:', JSON.stringify(result, null, 2));
