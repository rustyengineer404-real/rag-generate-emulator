export default function SchemaViewer({ schemaTree, loading, error, onRefresh, refreshing }) {
  if (loading) {
    return <div className="card"><p className="meta">Loading schema…</p></div>;
  }

  if (error) {
    return <div className="card"><div className="error">{error}</div></div>;
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0 }}>Schema</h2>
          <p className="meta">Database: {schemaTree?.database}</p>
        </div>
        <button type="button" className="secondary" onClick={onRefresh} disabled={refreshing}>
          {refreshing ? 'Refreshing…' : 'Refresh Schema'}
        </button>
      </div>

      <div className="schema-tree">
        {schemaTree?.tree?.map((table) => (
          <div key={table.name} className="schema-table">
            <h3>{table.name}</h3>
            {table.columns.map((col) => (
              <div key={col.name} className="schema-column">
                ├── {col.name}
                {col.primaryKey && ' PK'}
                {col.foreignKey && ' FK'}
                {col.references && ` → ${col.references.table}.${col.references.column}`}
              </div>
            ))}
            {table.relationships.map((rel) => (
              <div key={`${rel.column}-${rel.referencedTable}`} className="schema-relation">
                | 1:N ↓ {table.name}.{rel.column} → {rel.referencedTable}.{rel.referencedColumn}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
