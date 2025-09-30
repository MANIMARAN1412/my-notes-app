import { supabase } from '@/lib/supabase';

export const getSecureFileUrl = async (filePath) => {
  if (!filePath) return null;

  try {
    console.log('Generating signed URL for file:', filePath);
    
    // Generate signed URL (valid for 1 hour)
    const { data, error } = await supabase.storage
      .from('note-files')
      .createSignedUrl(filePath, 3600); // 3600 seconds = 1 hour

    if (error) {
      console.error('Signed URL error:', error);
      throw error;
    }

    if (data && data.signedUrl) {
      console.log('✅ Signed URL generated successfully');
      return data.signedUrl;
    }
    
    throw new Error('No signed URL data returned');
    
  } catch (error) {
    console.error('❌ Error generating signed URL, trying public URL:', error);
    
    // Since bucket is private, public URL might not work, but let's try
    try {
      const { data } = supabase.storage
        .from('note-files')
        .getPublicUrl(filePath);
      
      console.log('⚠️ Using public URL (may not work for private bucket)');
      return data.publicUrl;
    } catch (fallbackError) {
      console.error('❌ Public URL also failed:', fallbackError);
      return null;
    }
  }
};