'use client';

import { supabase } from '@/lib/supabase';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';

export default function EditNotePage() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [existingFile, setExistingFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const params = useParams();
  const noteId = params.id;

  useEffect(() => {
    fetchNote();
  }, [noteId]);

  const fetchNote = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      // Fetch the specific note
      const { data: note, error } = await supabase
        .from('notes')
        .select('*')
        .eq('id', noteId)
        .eq('user_id', user.id)
        .single();

      if (error) {
        throw error;
      }

      if (!note) {
        throw new Error('Note not found');
      }

      // Populate form with existing data
      setTitle(note.title || '');
      setContent(note.content || '');
      setExistingFile(note.file_path);

      setLoading(false);
    } catch (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError('');
    }
  };

  const removeExistingFile = () => {
    setExistingFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('You must be logged in to edit a note');
        return;
      }

      let filePath = existingFile;
      let fileToDelete = null;

      // Handle file changes
      if (file) {
        // Upload new file
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
        const newFilePath = `${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('note-files')
          .upload(newFilePath, file);

        if (uploadError) {
          throw new Error('File upload failed: ' + uploadError.message);
        }

        // Mark old file for deletion if it exists
        if (existingFile) {
          fileToDelete = existingFile;
        }

        filePath = newFilePath;
      } else if (!existingFile) {
        // No file selected and no existing file - set to null
        filePath = null;
      }

      // Update the note in database
      const { error: updateError } = await supabase
        .from('notes')
        .update({
          title: title.trim(),
          content: content.trim(),
          file_path: filePath,
          updated_at: new Date().toISOString()
        })
        .eq('id', noteId)
        .eq('user_id', user.id);

      if (updateError) {
        // Delete newly uploaded file if update fails
        if (file && filePath !== existingFile) {
          await supabase.storage.from('note-files').remove([filePath]);
        }
        throw updateError;
      }

      // Delete old file if it was replaced
      if (fileToDelete) {
        await supabase.storage.from('note-files').remove([fileToDelete]);
      }

      // Redirect to dashboard after successful update
      router.push('/dashboard');
      router.refresh();

    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading note...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <Link 
            href="/dashboard" 
            className="text-blue-500 hover:text-blue-700 mr-4"
          >
            ← Back to Notes
          </Link>
          <h1 className="text-3xl font-bold">Edit Note</h1>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {/* Note Form */}
        <form onSubmit={handleSubmit} className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4">
          {/* Title Field */}
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="title">
              Title *
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter note title"
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>

          {/* Content Field */}
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="content">
              Content *
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter your note content"
              rows="6"
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>

          {/* File Upload Field */}
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="file">
              Update File (Optional)
            </label>
            
            {/* Existing File Display */}
            {existingFile && !file && (
              <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-green-600 mr-2">✓</span>
                    <span className="text-sm">Current file attached</span>
                    <a 
                      href={supabase.storage.from('note-files').getPublicUrl(existingFile).data.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-blue-500 hover:text-blue-700 underline text-sm"
                    >
                      View File
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={removeExistingFile}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {/* File Input */}
            <input
              id="file"
              type="file"
              onChange={handleFileChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              accept="image/*,.pdf,.doc,.docx,.txt"
            />
            <p className="text-gray-600 text-xs mt-1">
              Max file size: 5MB. Supported: Images, PDF, Word, Text files
            </p>
            {file && (
              <p className="text-green-600 text-sm mt-1">
                New file selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-between">
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:bg-blue-300"
            >
              {saving ? 'Updating...' : 'Update Note'}
            </button>
            
            <Link 
              href="/dashboard"
              className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}