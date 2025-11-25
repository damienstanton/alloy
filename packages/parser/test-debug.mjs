import ts from 'typescript';

const source1 = `
const Card = () => (
  <div className="card">
    <h2>Title</h2>
    <p>Content</p>
  </div>
);
`;

const source2 = `
interface ButtonProps {
  label: string;
  onClick: () => void;
}
const Button: React.FC<ButtonProps> = ({ label, onClick }) => (
  <button onClick={onClick}>{label}</button>
);
`;

const sf1 = ts.createSourceFile('test.tsx', source1, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const sf2 = ts.createSourceFile('test.tsx', source2, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

console.log('Source 1 - Card component:');
ts.forEachChild(sf1, (node) => {
  if (ts.isVariableStatement(node)) {
    const decl = node.declarationList.declarations[0];
    if (decl?.initializer && ts.isArrowFunction(decl.initializer)) {
      console.log('Body kind:', ts.SyntaxKind[decl.initializer.body.kind]);
      console.log('Is JSX?', ts.isJsxElement(decl.initializer.body));
      console.log('Is Paren?', ts.isParenthesizedExpression(decl.initializer.body));
    }
  }
});

console.log('\nSource 2 - Button with destructuring:');
ts.forEachChild(sf2, (node) => {
  if (ts.isVariableStatement(node)) {
    const decl = node.declarationList.declarations[0];
    if (decl?.initializer && ts.isArrowFunction(decl.initializer)) {
      console.log('Body kind:', ts.SyntaxKind[decl.initializer.body.kind]);
      console.log('Params:', decl.initializer.parameters.map(p => p.name.getText()));
    }
  }
});
