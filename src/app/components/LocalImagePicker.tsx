import { useRef, useState } from 'react';
import { FolderOpen, X, Loader2, AlertCircle } from 'lucide-react';
import { ADMIN_UNAUTHORIZED_EVENT, API_BASE_URL, authHeaders } from '../../config/api';

interface LocalImagePickerProps {
  selected: string[];
  onChange: (urls: string[]) => void;
  max?: number;
}

export const LocalImagePicker = ({ selected, onChange, max = 6 }: LocalImagePickerProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${API_BASE_URL}/api/upload/single`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: formData,
    });

    if (response.status === 401) {
      window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
      throw new Error('Session expirée');
    }

    if (!response.ok) {
      throw new Error('Erreur lors de l\'upload');
    }

    const data = await response.json();
    return data.imageUrl;
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;

    const remaining = max - selected.length;
    const toUpload = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remaining);

    if (toUpload.length === 0) return;

    setUploading(true);
    setUploadError('');
    try {
      const uploadedUrls = await Promise.all(toUpload.map(uploadImage));
      onChange([...selected, ...uploadedUrls]);
    } catch (error) {
      console.error('Erreur upload:', error);
      setUploadError("Erreur lors de l'envoi des images. Vérifiez votre connexion puis réessayez.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={selected.length >= max || uploading}
        className="group flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-paper px-5 py-8 text-center transition-colors hover:border-brand hover:bg-brand-tint disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-slate-300 disabled:hover:bg-paper"
      >
        {uploading ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
            <span className="text-sm font-semibold text-ink">Upload en cours...</span>
          </>
        ) : (
          <>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-sm transition-transform group-hover:-translate-y-0.5">
              <FolderOpen className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold text-ink">Choisir des photos</span>
          </>
        )}
        <span className="font-mono text-[11px] text-slate-500">
          {selected.length}/{max} photo{max > 1 ? 's' : ''} — la première sera l&apos;image principale
        </span>
      </button>

      {uploadError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {uploadError}
        </div>
      )}

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {selected.map((url, index) => (
            <div key={`img-${index}`} className="group relative animate-pop">
              <img
                src={url}
                alt={`Photo ${index + 1}`}
                className={`h-24 w-24 rounded-xl bg-sand object-cover ${index === 0 ? 'ring-2 ring-brand ring-offset-2' : 'ring-1 ring-line'}`}
              />
              {index === 0 && (
                <span className="absolute bottom-1.5 left-1.5 rounded bg-ink px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-white uppercase">
                  Principale
                </span>
              )}
              <button
                type="button"
                onClick={() => onChange(selected.filter((_, i) => i !== index))}
                aria-label={`Retirer la photo ${index + 1}`}
                className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white shadow-md transition hover:bg-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
