// Update the component to handle editing
import { useState, useEffect } from 'react';
import { createNote, updateNote } from '../lib/notes';

export default function CreateNoteForm({ userId, onNoteCreated, editingNote, onCancelEdit }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingNote) {
      setTitle(editingNote.title);
      setContent(editingNote.content);
    } else {
      setTitle('');
      setContent('');
    }
  }, [editingNote]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingNote) {
        const updatedNote = await updateNote(editingNote.id, title, content);
        onNoteCreated(updatedNote); // This will refresh the list
        onCancelEdit();
      } else {
        const newNote = await createNote(title, content, userId);
        onNoteCreated(newNote);
        setTitle('');
        setContent('');
      }
    } catch (error) {
      console.error('Error saving note:', error);
      alert('Error saving note. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setTitle('');
    setContent('');
    onCancelEdit();
  };

  return (
    <form onSubmit={handleSubmit} className="mb-8">
      <h2 className="text-xl font-bold mb-4">
        {editingNote ? 'Edit Note' : 'Create New Note'}
      </h2>
      
      {/* ... rest of the form remains the same ... */}
      
      <div className="space-x-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : (editingNote ? 'Update Note' : 'Create Note')}
        </button>
        
        {editingNote && (
          <button
            type="button"
            onClick={handleCancel}
            className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}