import React, { useState, useEffect } from 'react';

const API_URL = 'http://localhost:5000/api/documents';
const IMAGES_API_URL = 'http://localhost:5000/api/images';

function App() {
  const [activeTab, setActiveTab] = useState('docs');
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState({ message: '', type: '' });

  const [documents, setDocuments] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Work');
  const [tagInput, setTagInput] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const [images, setImages] = useState([]);
  const [imageTitle, setImageTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const showAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => {
      setAlert({ message: '', type: '' });
    }, 5000);
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setCategory('Work');
    setTagInput('');
    setEditingId(null);
  };

  const resetImageForm = () => {
    setImageTitle('');
    setSelectedFile(null);
    setPreviewUrl(null);
    const fileInput = document.getElementById('image-file-input');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      let url = `${API_URL}?`;
      if (filterCategory) {
        url += `category=${filterCategory}&`;
      }
      if (searchQuery) {
        url += `search=${encodeURIComponent(searchQuery)}&`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Could not fetch documents from backend.');
      }
      const data = await response.json();
      setDocuments(data);
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDocSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      showAlert('Please enter a title and content.', 'danger');
      return;
    }

    const tagsArray = tagInput
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    const documentData = {
      title: title.trim(),
      content: content.trim(),
      category,
      tags: tagsArray
    };

    setIsLoading(true);
    try {
      let response;
      if (editingId) {
        response = await fetch(`${API_URL}/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(documentData)
        });
      } else {
        response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(documentData)
        });
      }

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Something went wrong processing document');
      }

      showAlert(
        editingId ? 'Document updated successfully!' : 'Document created successfully!',
        'success'
      );
      resetForm();
      fetchDocuments();
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditClick = (doc) => {
    setEditingId(doc._id);
    setTitle(doc.title);
    setContent(doc.content);
    setCategory(doc.category);
    setTagInput(doc.tags ? doc.tags.join(', ') : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDocDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Could not delete the document');
      }
      showAlert('Document deleted successfully!', 'success');
      fetchDocuments();
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchImages = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(IMAGES_API_URL);
      if (!response.ok) {
        throw new Error('Could not fetch images from backend.');
      }
      const data = await response.json();
      setImages(data);
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        showAlert('Please select an image file (PNG, JPG, JPEG, GIF, WEBP)', 'danger');
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleImageSubmit = async (e) => {
    e.preventDefault();

    if (!imageTitle.trim()) {
      showAlert('Please enter an image title', 'danger');
      return;
    }

    if (!selectedFile) {
      showAlert('Please select an image file to upload', 'danger');
      return;
    }

    setIsLoading(true);

    const formData = new FormData();
    formData.append('title', imageTitle.trim());
    formData.append('image', selectedFile);

    try {
      const response = await fetch(IMAGES_API_URL, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Something went wrong uploading the image');
      }

      showAlert('Image uploaded successfully!', 'success');
      resetImageForm();
      fetchImages();
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this image? This will permanently delete the physical file from the server.')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${IMAGES_API_URL}/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Could not delete the image');
      }
      showAlert('Image deleted successfully!', 'success');
      fetchImages();
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'docs') {
      const delayDebounceFn = setTimeout(() => {
        fetchDocuments();
      }, 300);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [filterCategory, searchQuery, activeTab]);

  useEffect(() => {
    if (activeTab === 'images') {
      fetchImages();
    }
  }, [activeTab]);

  return (
    <div className="app-container">
      <header className="header">
        <h1>ZenDocs Workspace</h1>
        <p>MERN CRUD Document Manager & Static Image Cloud (Learning Level)</p>
        
        <div className="tab-navigation">
          <button 
            className={`tab-btn ${activeTab === 'docs' ? 'active' : ''}`}
            onClick={() => setActiveTab('docs')}
          >
            📄 Document Manager
          </button>
          <button 
            className={`tab-btn ${activeTab === 'images' ? 'active' : ''}`}
            onClick={() => setActiveTab('images')}
          >
            🖼️ Image Cloud Gallery
          </button>
        </div>
      </header>

      {alert.message && (
        <div className={`alert-banner alert-${alert.type}`}>
          <span>{alert.message}</span>
          <button 
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem', color: 'inherit' }} 
            onClick={() => setAlert({ message: '', type: '' })}
          >
            ✕
          </button>
        </div>
      )}

      {activeTab === 'docs' ? (
        <main className="main-content">
          <section>
            <div className="card">
              <h2 className="card-title">
                {editingId ? '✏️ Edit Document' : '➕ Create Document'}
              </h2>
              
              <form onSubmit={handleDocSubmit}>
                <div className="form-group">
                  <label htmlFor="doc-title">Document Title</label>
                  <input
                    id="doc-title"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Weekly Meeting Notes"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="doc-category">Category</label>
                  <select
                    id="doc-category"
                    className="form-control"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={isLoading}
                  >
                    <option value="Work">Work</option>
                    <option value="Personal">Personal</option>
                    <option value="Ideas">Ideas</option>
                    <option value="Drafts">Drafts</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="doc-tags">Tags (comma-separated)</label>
                  <input
                    id="doc-tags"
                    type="text"
                    className="form-control"
                    placeholder="e.g. sprint-2, retro, database"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    disabled={isLoading}
                  />
                  <p className="tags-helper">Separated tags by commas (e.g. tag1, tag2)</p>
                </div>

                <div className="form-group">
                  <label htmlFor="doc-content">Content</label>
                  <textarea
                    id="doc-content"
                    className="form-control"
                    placeholder="Type your notes or document text here..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="button-group">
                  <button type="submit" className="btn btn-primary" disabled={isLoading}>
                    {isLoading ? 'Processing...' : editingId ? 'Save Changes' : 'Insert Document'}
                  </button>
                  
                  {editingId && (
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={resetForm}
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </section>

          <section>
            <div className="controls-panel">
              <div className="filter-group">
                <label htmlFor="search-box" style={{ fontWeight: 'bold', color: '#475569' }}>Search:</label>
                <input
                  id="search-box"
                  type="text"
                  placeholder="Search title or content..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  disabled={isLoading}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-select" style={{ fontWeight: 'bold', color: '#475569' }}>Filter:</label>
                <select
                  id="filter-select"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  disabled={isLoading}
                >
                  <option value="">All Categories</option>
                  <option value="Work">Work</option>
                  <option value="Personal">Personal</option>
                  <option value="Ideas">Ideas</option>
                  <option value="Drafts">Drafts</option>
                </select>
              </div>
            </div>

            {isLoading && documents.length === 0 ? (
              <div className="empty-state">Loading documents...</div>
            ) : (
              <>
                {documents.length === 0 ? (
                  <div className="card empty-state">
                    <h3>No Documents Found</h3>
                    <p>Create a document on the left panel to populate your database!</p>
                  </div>
                ) : (
                  <div className="documents-grid">
                    {documents.map((doc) => (
                      <article 
                        key={doc._id} 
                        className={`card doc-card category-${doc.category.toLowerCase()}`}
                      >
                        <div className="doc-header">
                          <h3 className="doc-title">{doc.title}</h3>
                          <span className={`badge badge-${doc.category.toLowerCase()}`}>
                            {doc.category}
                          </span>
                        </div>
                        
                        <p className="doc-content">{doc.content}</p>
                        
                        <div className="doc-footer">
                          {doc.tags && doc.tags.length > 0 && (
                            <div className="tags-list">
                              {doc.tags.map((tag, idx) => (
                                <span key={idx} className="tag">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="doc-actions">
                            <span className="doc-date">
                              Created: {new Date(doc.createdAt).toLocaleDateString()}
                            </span>
                            
                            <div className="action-buttons">
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleEditClick(doc)}
                                disabled={isLoading}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDocDelete(doc._id)}
                                disabled={isLoading}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      ) : (
        <main className="main-content">
          <section>
            <div className="card">
              <h2 className="card-title">🖼️ Upload New Image</h2>
              
              <form onSubmit={handleImageSubmit}>
                <div className="form-group">
                  <label htmlFor="image-title">Image Caption/Title</label>
                  <input
                    id="image-title"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Project wireframe draft"
                    value={imageTitle}
                    onChange={(e) => setImageTitle(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="image-file-input">Select Image File</label>
                  <input
                    id="image-file-input"
                    type="file"
                    className="form-control image-file-input"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isLoading}
                  />
                  <p className="tags-helper">Accepted types: JPG, JPEG, PNG, GIF, WEBP (Max 5MB)</p>
                </div>

                {previewUrl && (
                  <div className="image-preview-container">
                    <p className="preview-label">✨ Selected File Preview:</p>
                    <img 
                      src={previewUrl} 
                      alt="Selected Preview" 
                      className="selected-preview-img" 
                    />
                    <button 
                      type="button" 
                      className="btn btn-danger btn-sm remove-preview-btn" 
                      onClick={resetImageForm}
                      disabled={isLoading}
                    >
                      Clear Selection
                    </button>
                  </div>
                )}

                <div className="button-group">
                  <button type="submit" className="btn btn-primary" disabled={isLoading}>
                    {isLoading ? 'Uploading to Server...' : '🚀 Upload & Save Image'}
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section>
            {isLoading && images.length === 0 ? (
              <div className="empty-state">Retrieving static assets...</div>
            ) : (
              <>
                {images.length === 0 ? (
                  <div className="card empty-state">
                    <h3>No Images Stored Yet</h3>
                    <p>Select a local file on the left panel to upload it and store it in your database!</p>
                  </div>
                ) : (
                  <div className="images-grid">
                    {images.map((img) => (
                      <article key={img._id} className="card image-card">
                        <div className="image-wrapper">
                          <img 
                            src={img.imageUrl} 
                            alt={img.title} 
                            className="gallery-thumbnail"
                            onError={(e) => {
                              e.target.src = 'https://placehold.co/600x400?text=Image+Not+Found';
                            }}
                          />
                        </div>
                        
                        <div className="image-card-details">
                          <h3 className="image-card-title">{img.title}</h3>
                          
                          <div className="image-meta">
                            <span>📦 Size: {formatBytes(img.size)}</span>
                            <span>📅 Date: {new Date(img.createdAt).toLocaleDateString()}</span>
                          </div>

                          <div className="image-card-actions">
                            <a 
                              href={img.imageUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="btn btn-secondary btn-sm open-image-btn"
                              style={{ display: 'inline-block', textDecoration: 'none', textAlign: 'center' }}
                            >
                              🔍 View Full
                            </a>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleImageDelete(img._id)}
                              disabled={isLoading}
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
