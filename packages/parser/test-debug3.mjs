import { parseComponents } from './dist/index.js';

const source = `
const Card = () => (
  <div className="card">
    <h2>Title</h2>
    <p>Content</p>
  </div>
);
`;

try {
  const result = parseComponents(source);
  console.log('Parse result tag:', result.tag);
  
  if (result.tag === 'ok') {
    console.log('Components count:', result.value.length);
    if (result.value.length > 0) {
      const comp = result.value[0];
      console.log('Component name:', comp.name);
      console.log('Has body?', !!comp.body);
      console.log('Body:', JSON.stringify(comp.body, null, 2));
    }
  } else {
    console.log('Error:', result.error);
  }
} catch (error) {
  console.error('Exception:', error.message);
  console.error(error.stack);
}
