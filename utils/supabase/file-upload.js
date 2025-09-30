import { supabase } from '@/lib/supabase';

export const uploadFile = async (file, userId) => {
  try {
    if (!file || !userId) {
      throw new Error('File and user ID are required');
    }

    // Generate unique file name
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${userId}/${fileName}`;

    // Upload file to Supabase Storage
    const { data, error } = await supabase.storage
      .from('note-files')
      .upload(filePath, file);

    if (error) {
      throw error;
    }

    return filePath;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

export const getFileUrl = (filePath) => {
  if (!filePath) return null;
  
  const { data } = supabase.storage
    .from('note-files')
    .getPublicUrl(filePath);
  
  return data.publicUrl;
};

export const deleteFile = async (filePath) => {
  try {
    if (!filePath) return;

    const { error } = await supabase.storage
      .from('note-files')
      .remove([filePath]);

    if (error) {
      console.error('Error deleting file:', error);
    }
  } catch (error) {
    console.error('Error in deleteFile:', error);
  }
};