import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../contexts/AdminContext';
import { LoadingSpinner } from '../components/Common/LoadingSpinner';
import {
  CodeBracketIcon,
  CubeIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

export function Schema() {
  const { apiClient } = useAdmin();
  const [schema, setSchema] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedModels, setExpandedModels] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadSchema();
  }, []);

  const loadSchema = async () => {
    try {
      setLoading(true);
      const schemaData = await apiClient.getSchema();
      setSchema(schemaData);
    } catch (err: any) {
      setError(err.message || 'Failed to load schema');
    } finally {
      setLoading(false);
    }
  };

  const toggleModel = (modelName: string) => {
    const newExpanded = new Set(expandedModels);
    if (newExpanded.has(modelName)) {
      newExpanded.delete(modelName);
    } else {
      newExpanded.add(modelName);
    }
    setExpandedModels(newExpanded);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-screen">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="card bg-red-50 border-red-200">
          <h2 className="text-xl font-bold text-red-900 mb-2">Error Loading Schema</h2>
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  const models = schema ? Object.keys(schema) : [];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-green-100 rounded-lg p-3">
                <CodeBracketIcon className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <h1 className="text-3xl font-bold text-gray-900">API Schema</h1>
                <p className="text-gray-600 mt-1">
                  {models.length} model{models.length !== 1 ? 's' : ''} available
                </p>
              </div>
            </div>
            <Link to="/" className="btn-secondary inline-flex items-center">
              <ArrowRightIcon className="h-5 w-5 mr-2 rotate-180" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Models List */}
        <div className="space-y-4">
          {models.map((modelName) => {
            const model = schema[modelName];
            const isExpanded = expandedModels.has(modelName);
            const fields = model.fields ? Object.keys(model.fields) : [];

            return (
              <div key={modelName} className="card">
                <button
                  onClick={() => toggleModel(modelName)}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <div className="flex items-center">
                    <CubeIcon className="h-6 w-6 text-primary-600 mr-3" />
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-gray-900">{modelName}</h3>
                      <p className="text-sm text-gray-600">
                        {fields.length} field{fields.length !== 1 ? 's' : ''} • Resource: /{model.resource}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                  ) : (
                    <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4">
                    <div className="border-t border-gray-200 pt-4">
                      <h4 className="text-sm font-semibold text-gray-900 mb-3">Fields</h4>
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                Field
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                Type
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                Widget
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                Constraints
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {fields.map((fieldName) => {
                              const field = model.fields[fieldName];
                              const constraints = [];
                              
                              if (field.primaryKey) constraints.push('Primary Key');
                              if (field.unique) constraints.push('Unique');
                              if (!field.allowNull) constraints.push('Required');
                              if (field.autoIncrement) constraints.push('Auto Increment');
                              if (field.isForeignKey) constraints.push('Foreign Key');

                              return (
                                <tr key={fieldName} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                    {field.name}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-600 font-mono">
                                    {field.type?.key || 'unknown'}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-600">
                                    {field.widget || 'text'}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-600">
                                    {constraints.length > 0 ? (
                                      <div className="flex flex-wrap gap-1">
                                        {constraints.map((constraint, idx) => (
                                          <span
                                            key={idx}
                                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
                                          >
                                            {constraint}
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">None</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Relationships */}
                      {model.relationships && Object.keys(model.relationships).length > 0 && (
                        <div className="mt-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">Relationships</h4>
                          <div className="space-y-2">
                            {Object.entries(model.relationships).map(([relName, rel]: [string, any]) => (
                              <div key={relName} className="flex items-center text-sm">
                                <span className="font-medium text-gray-900 mr-2">{relName}:</span>
                                <span className="text-gray-600">
                                  {rel.type} → {rel.target}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Raw JSON */}
                      <details className="mt-4">
                        <summary className="text-sm font-semibold text-gray-900 cursor-pointer hover:text-primary-600">
                          View Raw JSON
                        </summary>
                        <pre className="mt-2 p-4 bg-gray-900 text-gray-100 rounded-lg overflow-x-auto text-xs">
                          {JSON.stringify(model, null, 2)}
                        </pre>
                      </details>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Export Options */}
        <div className="mt-8 card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Schema</h3>
          <div className="flex gap-3">
            <button
              onClick={() => {
                const blob = new Blob([JSON.stringify(schema, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'schema.json';
                a.click();
              }}
              className="btn-secondary"
            >
              Download JSON
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(schema, null, 2));
                alert('Schema copied to clipboard!');
              }}
              className="btn-secondary"
            >
              Copy to Clipboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
