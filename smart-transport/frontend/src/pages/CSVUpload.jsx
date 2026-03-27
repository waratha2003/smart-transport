import { useState, useCallback } from 'react';
import { Upload, FileText, CheckCircle, XCircle, AlertTriangle, Download, Trash2, Eye, EyeOff } from 'lucide-react';
import { csvAPI } from '../services';

const CSVUpload = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedType, setSelectedType] = useState('');
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle, uploading, uploaded, importing, completed, error
  const [uploadResult, setUploadResult] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState(null);
  const [showPreview, setShowPreview] = useState(true);
  const [supportedTypes, setSupportedTypes] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  // Fetch supported types on mount
  const fetchSupportedTypes = async () => {
    try {
      const data = await csvAPI.getTypes();
      setSupportedTypes(data.supported_types || []);
    } catch (err) {
      console.error('Failed to fetch supported types:', err);
    }
  };

  // Handle file selection
  const handleFileSelect = (file) => {
    if (file && file.type === 'text/csv' && file.name.endsWith('.csv')) {
      setSelectedFile(file);
      setError(null);
      setUploadStatus('idle');
      setUploadResult(null);
      setImportResult(null);
    } else {
      setError('Please select a valid CSV file');
    }
  };

  // Drag and drop handlers
  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  }, []);

  // Upload file
  const handleUpload = async () => {
    if (!selectedFile || !selectedType) {
      setError('Please select a file and CSV type');
      return;
    }

    setUploadStatus('uploading');
    setError(null);

    try {
      const result = await csvAPI.upload(selectedFile, selectedType);
      setUploadResult(result);
      setUploadStatus(result.validation?.valid ? 'uploaded' : 'error');

      if (!result.validation?.valid) {
        setError(`Validation failed: ${result.validation.invalid_rows} rows have errors`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
      setUploadStatus('error');
    }
  };

  // Import data
  const handleImport = async () => {
    if (!uploadResult?.file_id) return;

    setUploadStatus('importing');
    setError(null);

    try {
      const result = await csvAPI.import(uploadResult.file_id, selectedType);
      setImportResult(result);
      setUploadStatus('completed');
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed');
      setUploadStatus('error');
    }
  };

  // Download template
  const handleDownloadTemplate = async (type) => {
    try {
      const blob = await csvAPI.export(type, {}, 'template');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}_template.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Template download failed:', err);
    }
  };

  // Reset form
  const handleReset = () => {
    setSelectedFile(null);
    setSelectedType('');
    setUploadStatus('idle');
    setUploadResult(null);
    setImportResult(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CSV Import/Export</h1>
          <p className="text-gray-500 mt-1">Bulk import data or export to CSV</p>
        </div>
        <button
          onClick={fetchSupportedTypes}
          className="px-4 py-2 text-sm text-teal-600 hover:text-teal-700"
        >
          Refresh Types
        </button>
      </div>

      {/* Supported Types Quick Reference */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Supported CSV Types</h3>
        <div className="flex flex-wrap gap-2">
          {supportedTypes.map((type) => (
            <button
              key={type.type}
              onClick={() => {
                setSelectedType(type.type);
                setError(null);
              }}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                selectedType === type.type
                  ? 'bg-teal-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {type.type}
              <span className="ml-1 text-xs opacity-60">({type.table})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Upload Area */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload CSV File</h2>

        {/* Drag and Drop Zone */}
        <div
          className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive
              ? 'border-teal-500 bg-teal-50'
              : selectedFile
              ? 'border-teal-400 bg-green-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept=".csv"
            onChange={(e) => handleFileSelect(e.target.files[0])}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={uploadStatus === 'importing'}
          />

          <Upload className={`mx-auto h-12 w-12 ${
            dragActive ? 'text-teal-500' : 'text-gray-400'
          }`} />

          {selectedFile ? (
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-xs text-gray-500">
                {(selectedFile.size / 1024).toFixed(2)} KB
              </p>
              <p className="text-xs text-green-600 mt-1">Ready to upload</p>
            </div>
          ) : (
            <div className="mt-4">
              <p className="text-sm text-gray-600">
                Drag and drop your CSV file here, or click to browse
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Maximum file size: 10MB
              </p>
            </div>
          )}
        </div>

        {/* Type Selection */}
        {selectedFile && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              CSV Type <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              disabled={uploadStatus === 'importing'}
            >
              <option value="">Select CSV type...</option>
              {supportedTypes.map((type) => (
                <option key={type.type} value={type.type}>
                  {type.type} → {type.table}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex gap-3">
          {uploadStatus === 'idle' && (
            <button
              onClick={handleUpload}
              disabled={!selectedFile || !selectedType}
              className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="inline-block w-4 h-4 mr-2" />
              Upload & Validate
            </button>
          )}

          {uploadStatus === 'uploaded' && uploadResult?.ready_for_import && (
            <button
              onClick={handleImport}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              <CheckCircle className="inline-block w-4 h-4 mr-2" />
              Import to Database ({uploadResult.validation?.valid_rows} rows)
            </button>
          )}

          {(uploadStatus === 'uploaded' || uploadStatus === 'completed' || uploadStatus === 'error') && (
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
            >
              <Trash2 className="inline-block w-4 h-4 mr-2" />
              Upload New File
            </button>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <div className="flex items-start">
              <XCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Validation Results */}
      {uploadResult && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Validation Results</h2>
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="text-sm text-teal-600 hover:text-teal-700 flex items-center gap-1"
            >
              {showPreview ? (
                <>
                  <EyeOff className="w-4 h-4" /> Hide Preview
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" /> Show Preview
                </>
              )}
            </button>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="p-3 bg-gray-50 rounded-md">
              <p className="text-xs text-gray-500">Total Rows</p>
              <p className="text-lg font-semibold text-gray-900">
                {uploadResult.total_rows}
              </p>
            </div>
            <div className="p-3 bg-green-50 rounded-md">
              <p className="text-xs text-gray-500">Valid Rows</p>
              <p className="text-lg font-semibold text-green-700">
                {uploadResult.validation?.valid_rows || 0}
              </p>
            </div>
            <div className="p-3 bg-red-50 rounded-md">
              <p className="text-xs text-gray-500">Invalid Rows</p>
              <p className="text-lg font-semibold text-red-700">
                {uploadResult.validation?.invalid_rows || 0}
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-md">
              <p className="text-xs text-gray-500">Status</p>
              <p className={`text-lg font-semibold ${
                uploadResult.validation?.valid ? 'text-green-700' : 'text-amber-700'
              }`}>
                {uploadResult.validation?.valid ? 'Valid' : 'Has Errors'}
              </p>
            </div>
          </div>

          {/* Detailed Statistics */}
          {uploadResult.validation?.statistics && (
            <div className="mb-4 p-3 bg-gray-50 rounded-md">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Error Breakdown</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Required field errors:</span>
                  <span className="ml-2 font-medium">
                    {uploadResult.validation.statistics.requiredErrors}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Type errors:</span>
                  <span className="ml-2 font-medium">
                    {uploadResult.validation.statistics.typeErrors}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Foreign key errors:</span>
                  <span className="ml-2 font-medium">
                    {uploadResult.validation.statistics.foreignKeyErrors}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Duplicates:</span>
                  <span className="ml-2 font-medium">
                    {uploadResult.validation.statistics.duplicateErrors}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Error List */}
          {uploadResult.validation?.errors && uploadResult.validation.errors.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Validation Errors</h3>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {uploadResult.validation.errors.map((err, idx) => (
                  <div key={idx} className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {err}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data Preview */}
          {showPreview && uploadResult.preview && uploadResult.preview.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Data Preview (first 10 rows)</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {uploadResult.headers?.map((header) => (
                        <th
                          key={header}
                          className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {uploadResult.preview.slice(0, 5).map((row, idx) => (
                      <tr key={idx}>
                        {uploadResult.headers?.map((header) => (
                          <td key={`${idx}-${header}`} className="px-3 py-2 text-sm text-gray-900 whitespace-nowrap">
                            {row[header] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Import Success */}
      {importResult && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <CheckCircle className="w-6 h-6 text-green-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Import Completed</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="p-3 bg-green-50 rounded-md">
              <p className="text-xs text-gray-500">Successfully Imported</p>
              <p className="text-lg font-semibold text-green-700">
                {importResult.imported} rows
              </p>
            </div>
            <div className="p-3 bg-amber-50 rounded-md">
              <p className="text-xs text-gray-500">Skipped</p>
              <p className="text-lg font-semibold text-amber-700">
                {importResult.skipped} rows
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-md">
              <p className="text-xs text-gray-500">Total Processed</p>
              <p className="text-lg font-semibold text-blue-700">
                {importResult.total_rows} rows
              </p>
            </div>
          </div>

          {importResult.errors && importResult.errors.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Import Warnings</h3>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {importResult.errors.map((err, idx) => (
                  <div key={idx} className="text-sm text-amber-600 bg-amber-50 p-2 rounded">
                    {err}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Export Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Export Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {supportedTypes.map((type) => (
            <div
              key={type.type}
              className="flex items-center justify-between p-3 border border-gray-200 rounded-md"
            >
              <div>
                <p className="font-medium text-gray-900">{type.type}</p>
                <p className="text-xs text-gray-500">{type.table}</p>
              </div>
              <button
                onClick={() => csvAPI.export(type.type)}
                className="p-2 text-teal-600 hover:bg-teal-50 rounded"
                title={`Export ${type.type} to CSV`}
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Templates Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Download Templates</h2>
        <p className="text-sm text-gray-500 mb-4">
          Use these templates as a guide for formatting your CSV files
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {supportedTypes.map((type) => (
            <button
              key={type.type}
              onClick={() => csvAPI.downloadTemplate(type.type)}
              className="flex items-center p-3 border border-gray-200 rounded-md hover:border-teal-400 hover:bg-teal-50 transition-colors"
            >
              <FileText className="w-5 h-5 text-teal-600 mr-3" />
              <div className="text-left">
                <p className="font-medium text-gray-900">{type.type}_template.csv</p>
                <p className="text-xs text-gray-500">{type.required_fields.length} required fields</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CSVUpload;
