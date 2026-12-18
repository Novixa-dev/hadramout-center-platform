'use client';
import React, { useEffect, useRef, useState } from 'react';

export interface MediaDoc {
  id: number | string;
  filename?: string | null;
  alt?: string | null;
  url?: string | null;
  mimeType?: string | null;
  sizes?: {
    thumb?: { url?: string | null };
    card?: { url?: string | null };
    large?: { url?: string | null };
  } | null;
}

const STRINGS = {
  ar: {
    title: 'إدراج صورة',
    tabLibrary: 'مكتبة الوسائط',
    tabUpload: 'رفع من الجهاز',
    tabUrl: 'رابط مباشر',
    search: 'ابحث باسم الملف أو الوصف…',
    loading: 'جاري تحميل الصور…',
    empty: 'لا توجد صور مطابقة في مكتبة الوسائط.',
    altLabel: 'النص البديل (وصف الصورة للقارئات الصوتية وSEO)',
    altPlaceholder: 'مثال: صورة من فعاليات المؤتمر العلمي في المكلا',
    insert: 'إدراج الصورة',
    cancel: 'إلغاء',
    uploadDrop: 'اسحب صورة إلى هنا أو اضغط لاختيار ملف من جهازك',
    uploadHint: 'JPG · PNG · WebP · AVIF · GIF (حتى 100 ميغابايت)',
    uploading: 'جاري رفع الصورة…',
    uploadAndInsert: 'رفع وإدراج الصورة',
    uploadError: 'تعذّر رفع الصورة. تأكد من نوع الملف وصلاحيات الحساب.',
    urlLabel: 'رابط الصورة (HTTPS)',
    urlPlaceholder: 'https://example.com/image.jpg',
    linkTitle: 'إدراج أو تعديل رابط',
    linkLabel: 'عنوان الرابط (URL)',
    linkApply: 'حفظ الرابط',
    linkRemove: 'إزالة الرابط',
    close: 'إغلاق',
  },
  en: {
    title: 'Insert image',
    tabLibrary: 'Media library',
    tabUpload: 'Upload from device',
    tabUrl: 'Direct URL',
    search: 'Search by filename or alt text…',
    loading: 'Loading images…',
    empty: 'No matching images found in the media library.',
    altLabel: 'Alt text (accessibility & SEO description)',
    altPlaceholder: 'e.g. Conference session in Mukalla',
    insert: 'Insert image',
    cancel: 'Cancel',
    uploadDrop: 'Drag an image here or click to choose from your device',
    uploadHint: 'JPG · PNG · WebP · AVIF · GIF (up to 100 MB)',
    uploading: 'Uploading image…',
    uploadAndInsert: 'Upload & insert',
    uploadError: 'Could not upload image. Please check the file type and permissions.',
    urlLabel: 'Image URL (HTTPS)',
    urlPlaceholder: 'https://example.com/image.jpg',
    linkTitle: 'Insert or edit link',
    linkLabel: 'Link URL',
    linkApply: 'Apply link',
    linkRemove: 'Remove link',
    close: 'Close',
  },
} as const;

export const MediaPickerModal: React.FC<{
  lang: 'ar' | 'en';
  onSelect: (result: { src: string; alt: string }) => void;
  onClose: () => void;
}> = ({ lang, onSelect, onClose }) => {
  const t = STRINGS[lang];
  const [tab, setTab] = useState<'library' | 'upload' | 'url'>('library');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MediaDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<MediaDoc | null>(null);
  const [alt, setAlt] = useState('');

  // Upload tab state
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Direct URL tab state
  const [directUrl, setDirectUrl] = useState('https://');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (tab !== 'library') return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          limit: '24',
          sort: '-createdAt',
          depth: '0',
          'where[mimeType][like]': 'image/',
        });
        if (query.trim()) {
          params.set('where[or][0][filename][contains]', query.trim());
          params.set('where[or][1][alt][contains]', query.trim());
        }
        const res = await fetch(`/api/media?${params.toString()}`, { credentials: 'include', signal: ctrl.signal });
        if (!res.ok) throw new Error('fetch failed');
        const data = (await res.json()) as { docs?: MediaDoc[] };
        if (!ctrl.signal.aborted) setItems(data.docs ?? []);
      } catch {
        if (!ctrl.signal.aborted) setItems([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, tab]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    let active = true;
    const reader = new FileReader();
    reader.onload = () => {
      if (!active) return;
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (/^data:image\/(jpeg|png|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/.test(result)) {
        setPreviewUrl(result);
      } else {
        setPreviewUrl(null);
      }
    };
    reader.readAsDataURL(file);
    return () => {
      active = false;
    };
  }, [file]);

  const handleChooseFile = (f: File | null) => {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith('image/') || f.type === 'image/svg+xml') {
      setError(t.uploadError);
      return;
    }
    setFile(f);
    if (!alt) setAlt(f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
  };

  const handleInsertSelected = () => {
    if (!selected) return;
    const src = selected.sizes?.large?.url || selected.url || selected.sizes?.card?.url || '';
    if (!src) return;
    onSelect({ src, alt: alt.trim() || selected.alt || '' });
  };

  const handleUploadSubmit = async () => {
    if (!file || uploading) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (alt.trim()) fd.append('_payload', JSON.stringify({ alt: alt.trim() }));
      const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body: fd });
      const data = (await res.json()) as { doc?: MediaDoc; errors?: { message?: string }[] };
      if (!res.ok || !data.doc?.url) {
        throw new Error(data.errors?.[0]?.message || t.uploadError);
      }
      const src = data.doc.sizes?.large?.url || data.doc.url;
      onSelect({ src, alt: alt.trim() || data.doc.alt || '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.uploadError);
    } finally {
      setUploading(false);
    }
  };

  const handleInsertUrl = () => {
    const clean = directUrl.trim();
    if (!/^https?:\/\/.+/.test(clean) && !clean.startsWith('/')) return;
    onSelect({ src: clean, alt: alt.trim() });
  };

  return (
    <div className="hc-modal-backdrop" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="hc-modal" role="dialog" aria-modal="true" aria-labelledby="hc-media-title" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <header className="hc-modal__head">
          <h2 id="hc-media-title">{t.title}</h2>
          <button type="button" className="hc-modal__close" onClick={onClose} aria-label={t.close}>✕</button>
        </header>

        <div className="hc-modal__tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'library'} className={tab === 'library' ? 'is-active' : ''} onClick={() => setTab('library')}>
            {t.tabLibrary}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'upload'} className={tab === 'upload' ? 'is-active' : ''} onClick={() => setTab('upload')}>
            {t.tabUpload}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'url'} className={tab === 'url' ? 'is-active' : ''} onClick={() => setTab('url')}>
            {t.tabUrl}
          </button>
        </div>

        <div className="hc-modal__body">
          {tab === 'library' ? (
            <>
              <input
                type="search"
                className="hc-modal__input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                aria-label={t.search}
              />
              {loading ? (
                <p className="hc-modal__empty">{t.loading}</p>
              ) : items.length === 0 ? (
                <p className="hc-modal__empty">{t.empty}</p>
              ) : (
                <div className="hc-media-grid">
                  {items.map((item) => {
                    const thumb = item.sizes?.thumb?.url || item.sizes?.card?.url || item.url || '';
                    const isPicked = selected?.id === item.id;
                    return (
                      <button
                        key={String(item.id)}
                        type="button"
                        className={`hc-media-card ${isPicked ? 'is-selected' : ''}`}
                        onClick={() => {
                          setSelected(item);
                          setAlt(item.alt || item.filename?.replace(/\.[^.]+$/, '') || '');
                        }}
                      >
                        {thumb ? <img src={thumb} alt={item.alt || item.filename || ''} loading="lazy" /> : <span className="hc-media-card__ph" />}
                        <span className="hc-media-card__name">{item.filename || `#${item.id}`}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : tab === 'upload' ? (
            <div
              className="hc-dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleChooseFile(e.dataTransfer.files?.[0] ?? null);
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                hidden
                onChange={(e) => handleChooseFile(e.target.files?.[0] ?? null)}
              />
              {previewUrl ? (
                <img src={previewUrl} alt="" className="hc-dropzone__preview" />
              ) : null}
              <p className="hc-dropzone__title">{file ? file.name : t.uploadDrop}</p>
              <p className="hc-dropzone__hint">{t.uploadHint}</p>
            </div>
          ) : (
            <div className="hc-modal__field">
              <label htmlFor="hc-direct-url">{t.urlLabel}</label>
              <input
                id="hc-direct-url"
                type="url"
                dir="ltr"
                className="hc-modal__input"
                value={directUrl}
                onChange={(e) => setDirectUrl(e.target.value)}
                placeholder={t.urlPlaceholder}
              />
            </div>
          )}

          <div className="hc-modal__field">
            <label htmlFor="hc-media-alt">{t.altLabel}</label>
            <input
              id="hc-media-alt"
              type="text"
              className="hc-modal__input"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder={t.altPlaceholder}
            />
          </div>

          {error ? <p className="hc-modal__error" role="alert">{error}</p> : null}
        </div>

        <footer className="hc-modal__foot">
          <button type="button" className="hc-modal__btn hc-modal__btn--ghost" onClick={onClose}>
            {t.cancel}
          </button>
          {tab === 'library' ? (
            <button type="button" className="hc-modal__btn hc-modal__btn--primary" disabled={!selected} onClick={handleInsertSelected}>
              {t.insert}
            </button>
          ) : tab === 'upload' ? (
            <button type="button" className="hc-modal__btn hc-modal__btn--primary" disabled={!file || uploading} onClick={handleUploadSubmit}>
              {uploading ? t.uploading : t.uploadAndInsert}
            </button>
          ) : (
            <button type="button" className="hc-modal__btn hc-modal__btn--primary" disabled={directUrl.trim().length < 4} onClick={handleInsertUrl}>
              {t.insert}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};

export const LinkPickerModal: React.FC<{
  lang: 'ar' | 'en';
  initialUrl: string;
  onApply: (url: string) => void;
  onRemove: () => void;
  onClose: () => void;
}> = ({ lang, initialUrl, onApply, onRemove, onClose }) => {
  const t = STRINGS[lang];
  const [url, setUrl] = useState(initialUrl || 'https://');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="hc-modal-backdrop" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="hc-modal hc-modal--compact" role="dialog" aria-modal="true" aria-labelledby="hc-link-title" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <header className="hc-modal__head">
          <h2 id="hc-link-title">{t.linkTitle}</h2>
          <button type="button" className="hc-modal__close" onClick={onClose} aria-label={t.close}>✕</button>
        </header>
        <div className="hc-modal__body">
          <div className="hc-modal__field">
            <label htmlFor="hc-link-url">{t.linkLabel}</label>
            <input
              id="hc-link-url"
              type="url"
              dir="ltr"
              autoFocus
              className="hc-modal__input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onApply(url.trim()); } }}
              placeholder="https://hadramout.center/..."
            />
          </div>
        </div>
        <footer className="hc-modal__foot">
          {initialUrl ? (
            <button type="button" className="hc-modal__btn hc-modal__btn--danger" onClick={onRemove}>
              {t.linkRemove}
            </button>
          ) : null}
          <button type="button" className="hc-modal__btn hc-modal__btn--ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="button" className="hc-modal__btn hc-modal__btn--primary" onClick={() => onApply(url.trim())}>
            {t.linkApply}
          </button>
        </footer>
      </div>
    </div>
  );
};
