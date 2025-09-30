'use client';

import { supabase } from '@/lib/supabase';
import { getSecureFileUrl } from '@/utils/secure-urls';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [fileUrls, setFileUrls] = useState({});
  const router = useRouter();

  useEffect(() => {
    checkUser();
  }, []);

  // Generate secure URLs when notes load
  useEffect(() => {
    const generateSecureUrls = async () => {
      if (notes.length > 0) {
        const urls = {};
        
        for (const note of notes) {
          if (note.file_path) {
            try {
              const secureUrl = await getSecureFileUrl(note.file_path);
              urls[note.id] = secureUrl;
            } catch (error) {
              console.error('Error generating URL for note:', note.id, error);
              // Fallback to public URL
              const { data } = supabase.storage
                .from('note-files')
                .getPublicUrl(note.file_path);
              urls[note.id] = data.publicUrl;
            }
          }
        }
        
        setFileUrls(urls);
      }
    };

    if (notes.length > 0) {
      generateSecureUrls();
    }
  }, [notes]);

  const checkUser = async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      router.push('/login');
      return;
    }
    setUser(user);
    fetchNotes(user.id);
  };

  const fetchNotes = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching notes:', error);
      } else {
        setNotes(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (note) => {
    if (!user) {
      alert('You must be logged in to delete notes');
      return;
    }

    if (!confirm('Are you sure you want to delete this note?')) {
      return;
    }

    setDeleting(true);
    
    try {
      // Delete the file from storage if it exists
      if (note.file_path) {
        await supabase.storage
          .from('note-files')
          .remove([note.file_path]);
      }

      // Delete the note from database
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', note.id);

      if (error) {
        throw error;
      }

      // Remove the note from local state
      setNotes(prevNotes => prevNotes.filter(n => n.id !== note.id));
      
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete note: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading your notes...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">My Notes</h1>
        <Link 
          href="/dashboard/new" 
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          + New Note
        </Link>
      </div>

      <div className="grid gap-4">
        {notes.length > 0 ? (
          notes.map((note) => (
            <div key={note.id} className="border p-4 rounded shadow-sm">
              <h2 className="text-xl font-semibold mb-2">
                {note.title || 'Untitled Note'}
              </h2>
              
              <p className="text-gray-600 mb-4">
                {note.content ? (
                  note.content.length > 100 
                    ? `${note.content.substring(0, 100)}...` 
                    : note.content
                ) : (
                  'No content'
                )}
              </p>
              
              {/* File Display */}
              {note.file_path && (
                <div className="mb-3 p-2 bg-gray-50 rounded">
                  <div className="flex items-center text-sm text-gray-600">
                    <span className="mr-2">📎</span>
                    <a 
                      href={fileUrls[note.id] || supabase.storage.from('note-files').getPublicUrl(note.file_path).data.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:text-blue-700 underline"
                    >
                      View Attached File
                    </a>
                  </div>
                </div>
              )}
              
              <div className="flex justify-between items-center pt-3 border-t">
                <span className="text-sm text-gray-500">
                  {new Date(note.created_at).toLocaleDateString()}
                </span>
                
                <div className="flex gap-2">
                  <Link
                    href={`/dashboard/edit/${note.id}`}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
                  >
                    Edit
                  </Link>
                  
                  <button 
                    onClick={() => handleDelete(note)}
                    disabled={deleting}
                    className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm disabled:bg-red-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">No notes yet. Create your first note!</p>
          </div>
        )}
      </div>
    </div>
  );
}