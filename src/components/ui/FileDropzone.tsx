import { useEffect, useId, useRef, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { UploadCloud, FileText, X, Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/Pending'
import { buttonClasses } from '@/components/ui/buttonClasses'

interface FileDropzoneProps {
  /** Supabase Storage bucket name */
  bucket: string
  /** Storage path prefix, e.g. `${userId}/documents` */
  path: string
  /** MIME types accepted, e.g. `{ 'image/*': ['.jpg', '.png'], 'application/pdf': ['.pdf'] }` */
  accept: Record<string, string[]>
  /** Max file size in bytes. Defaults to 5MB. */
  maxSize?: number
  /**
   * Called with the public URL after a successful upload (single-file mode). May return a
   * promise: the zone stays pending until it settles, and a rejection is shown inline as
   * "We could not save …", so the caller's own write fails where the user is looking.
   */
  onUploadComplete: (url: string) => void | Promise<void>
  /** Prose shown inside the dropzone */
  label?: string
  /** Pre-existing file URL to show on initial render (single-file mode) */
  existingUrl?: string
  /** After a successful upload, return to the empty zone (for "add another" flows). */
  resetOnComplete?: boolean
  className?: string

  /** Enable multi-file upload. Defaults to false for backward compat. */
  multiple?: boolean
  /** Max number of files when multiple=true. Defaults to 5. */
  maxFiles?: number
  /** Called with storage paths after all uploads complete (multi-file mode) */
  onUploadsComplete?: (paths: string[]) => void
  /** Pre-existing file paths to show on initial render (multi-file mode) */
  existingPaths?: string[]
  /** If true, stores storage path instead of public URL. For private buckets. */
  privateMode?: boolean
}

type UploadState = 'idle' | 'uploading' | 'done' | 'error'

interface UploadedFile {
  name: string
  path: string
  status: 'uploading' | 'done' | 'error'
}

/** Storage keys reject some non-ASCII characters, so "Rōpū lease.pdf" becomes "Ropu-lease.pdf". */
function storageSafeName(name: string) {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '-')
}

/** ".pdf", ".jpg" → "PDF, JPG" for the hint and the refusal sentence. */
function formatList(accept: Record<string, string[]>) {
  return [
    ...new Set(
      Object.values(accept)
        .flat()
        .map((e) => e.replace('.', '').toUpperCase()),
    ),
  ]
    .filter((e) => e !== 'JPEG')
    .join(', ')
}

/**
 * Drag-and-drop file upload backed by Supabase Storage.
 *
 * Wave 5 ticket D: the zone used to be a focusable <div> with no role or name, so a keyboard
 * user landed on something that announced as nothing. Now the zone is only a drop target and
 * a mouse target; the keyboard path is a real button inside it (its click bubbles to the
 * zone's opener, so there is one handler and one tab stop). A refused file or a failed upload
 * is a role="alert" sentence under the zone, tied to the input and the button.
 *
 * Supports two modes:
 * - Single-file (default): calls onUploadComplete with the public URL
 * - Multi-file (multiple=true): tracks a list of files, calls onUploadsComplete with paths
 */
export function FileDropzone({
  bucket,
  path,
  accept,
  maxSize = 5 * 1024 * 1024,
  onUploadComplete,
  label,
  existingUrl,
  resetOnComplete = false,
  className,
  multiple = false,
  maxFiles = 5,
  onUploadsComplete,
  existingPaths,
  privateMode = false,
}: FileDropzoneProps) {
  // ---- Single-file mode state ----
  const [preview, setPreview] = useState<string | null>(existingUrl ?? null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const objectUrl = useRef<string | null>(null)

  // ---- Multi-file mode state ----
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(() =>
    (existingPaths ?? []).map((p) => ({
      name: p.split('/').pop() ?? p,
      path: p,
      status: 'done' as const,
    })),
  )

  const [error, setError] = useState<string | null>(null)
  const errorId = useId()
  const hintId = useId()

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    },
    [],
  )

  function showPreview(file: File | null) {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = file?.type.startsWith('image/') ? URL.createObjectURL(file) : null
    setPreview(objectUrl.current)
  }

  async function removeFile(filePath: string) {
    await supabase.storage.from(bucket).remove([filePath])
    const remaining = uploadedFiles.filter((f) => f.path !== filePath)
    setUploadedFiles(remaining)
    onUploadsComplete?.(remaining.map((f) => f.path))
  }

  const maxMb = Math.round(maxSize / 1024 / 1024)
  const formats = formatList(accept)
  const isAtMaxFiles = multiple && uploadedFiles.length >= maxFiles
  const isUploading =
    uploadState === 'uploading' || uploadedFiles.some((f) => f.status === 'uploading')

  function refuse(rejections: FileRejection[]) {
    const code = rejections[0]?.errors[0]?.code
    const name = rejections[0]?.file.name ?? 'That file'
    // react-dropzone's own messages are developer text ("File type must be …").
    setError(
      code === 'file-too-large'
        ? `${name} is too large. The limit is ${maxMb}MB.`
        : code === 'file-invalid-type'
          ? `${name} is not a file type we accept. Use ${formats}.`
          : code === 'too-many-files'
            ? `That is more than ${multiple ? maxFiles : 1} file${multiple ? 's' : ''}. Choose fewer.`
            : `We could not add ${name}. Try another file.`,
    )
  }

  async function uploadOne(file: File, upsert: boolean) {
    const filePath = `${path}/${Date.now()}-${storageSafeName(file.name)}`
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, { upsert })
    if (uploadError) {
      reportError('file dropzone: upload', uploadError, { bucket })
      return null
    }
    return filePath
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    maxSize,
    multiple,
    maxFiles: multiple ? maxFiles : 1,
    disabled: isAtMaxFiles || isUploading,
    // The button below is the keyboard path; a focusable zone as well would be a second,
    // unnamed tab stop for the same action.
    noKeyboard: true,
    onDropRejected: refuse,
    onDrop: async (acceptedFiles) => {
      if (acceptedFiles.length === 0) return
      setError(null)

      if (!multiple) {
        const file = acceptedFiles[0]
        setUploadState('uploading')
        setFileName(file.name)
        showPreview(file)

        const filePath = await uploadOne(file, true)
        if (!filePath) {
          showPreview(null)
          setFileName(null)
          setUploadState('error')
          setError(`We could not upload ${file.name}. Check your connection and try again.`)
          return
        }

        try {
          await onUploadComplete(
            supabase.storage.from(bucket).getPublicUrl(filePath).data.publicUrl,
          )
        } catch (e) {
          reportError('file dropzone: onUploadComplete', e, { bucket })
          showPreview(null)
          setFileName(null)
          setUploadState('error')
          setError(`We could not save ${file.name}. Try again.`)
          return
        }

        // With resetOnComplete the zone goes back to empty, but the status line below
        // keeps "<name> uploaded": it is the only thing saying the file saved.
        if (resetOnComplete) showPreview(null)
        setUploadState('done')
        return
      }

      // ---- Multi-file upload path ----
      const filesToUpload = acceptedFiles.slice(0, maxFiles - uploadedFiles.length)
      setUploadedFiles((prev) => [
        ...prev,
        ...filesToUpload.map((f) => ({ name: f.name, path: '', status: 'uploading' as const })),
      ])

      const settle = (name: string, next: UploadedFile) =>
        setUploadedFiles((prev) => {
          const copy = [...prev]
          const idx = copy.findIndex((f) => f.name === name && f.status === 'uploading')
          if (idx !== -1) copy[idx] = next
          return copy
        })

      for (const file of filesToUpload) {
        const filePath = await uploadOne(file, false)
        if (!filePath) {
          settle(file.name, { name: file.name, path: '', status: 'error' })
          setError(`We could not upload ${file.name}. Check your connection and try again.`)
          continue
        }
        const storedPath = privateMode
          ? filePath
          : supabase.storage.from(bucket).getPublicUrl(filePath).data.publicUrl
        settle(file.name, { name: file.name, path: storedPath, status: 'done' })
      }

      setUploadedFiles((prev) => {
        onUploadsComplete?.(prev.filter((f) => f.status === 'done').map((f) => f.path))
        return prev
      })
    },
  })

  const describedBy = error ? `${hintId} ${errorId}` : hintId
  const hasFile = !multiple && !(resetOnComplete && uploadState === 'done') && (preview || fileName)

  const zone = isAtMaxFiles ? (
    <div className="border-border-strong bg-surface rounded-12 border-2 border-dashed p-4 text-center">
      <p className="font-body text-text-muted text-sm">
        Maximum {maxFiles} files reached. Remove a file to upload more.
      </p>
    </div>
  ) : (
    <div
      {...getRootProps()}
      className={cn(
        'rounded-12 border-2 border-dashed p-6 text-center transition-colors duration-150',
        'flex min-h-[140px] flex-col items-center justify-center gap-3',
        isUploading ? 'cursor-progress' : 'cursor-pointer',
        isDragActive
          ? 'border-brand bg-brand-50'
          : error
            ? 'border-danger bg-surface'
            : 'border-border-strong bg-surface hover:border-brand',
      )}
    >
      <input
        {...getInputProps()}
        aria-label={label ?? (multiple ? 'Upload files' : 'Upload a file')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />

      {hasFile && !isDragActive ? (
        preview ? (
          <img
            src={preview}
            alt={fileName ? `Preview of ${fileName}` : 'Current file'}
            className="rounded-8 max-h-40 max-w-full object-contain"
          />
        ) : (
          <span className="text-text flex items-center gap-2">
            <FileText className="text-brand-hover h-6 w-6 flex-shrink-0" aria-hidden="true" />
            <span className="font-body max-w-[240px] truncate text-sm">{fileName}</span>
          </span>
        )
      ) : (
        <UploadCloud
          aria-hidden="true"
          className={cn('h-8 w-8', isDragActive ? 'text-brand-hover' : 'text-text-muted')}
        />
      )}

      <p
        className={cn(
          'font-body text-sm',
          isDragActive ? 'text-brand-900 font-medium' : 'text-text-muted',
        )}
      >
        {isDragActive
          ? multiple
            ? 'Drop the files to upload them'
            : 'Drop the file to upload it'
          : (label ?? (multiple ? 'Drag and drop files here' : 'Drag and drop a file here'))}
      </p>

      {/* No onClick: the click bubbles to the zone's own opener. A handler here as well
          would open the picker twice. aria-disabled, not disabled, so focus stays put
          while an upload runs. */}
      <button
        type="button"
        aria-disabled={isUploading || undefined}
        aria-describedby={describedBy}
        className={buttonClasses({
          variant: 'outline',
          size: 'sm',
          className: cn(isUploading && 'cursor-progress opacity-60'),
        })}
      >
        {multiple ? 'Choose files' : hasFile ? 'Choose another file' : 'Choose a file'}
      </button>

      <p id={hintId} className="font-body text-text-subtle text-sm">
        {formats}, up to {maxMb}MB{multiple ? ` each, ${maxFiles} files at most` : ''}
      </p>
    </div>
  )

  return (
    <div className={cn('w-full', className)}>
      {zone}

      {/* One polite region for progress. Storage gives no byte progress, so this names the
          step instead of inventing a percentage. */}
      {!multiple && (
        <p
          role="status"
          className="font-body text-text-muted mt-2 flex min-h-5 items-center gap-2 text-sm"
        >
          {uploadState === 'uploading' && (
            <>
              <Spinner size="sm" className="text-brand-hover" />
              Uploading {fileName}…
            </>
          )}
          {uploadState === 'done' && (
            <>
              <Check className="text-brand h-4 w-4" aria-hidden="true" />
              {fileName} uploaded
            </>
          )}
        </p>
      )}

      {multiple && uploadedFiles.length > 0 && (
        <ul className="mt-3 space-y-1">
          {uploadedFiles.map((f) => (
            <li
              key={f.path || f.name}
              className="font-body flex min-h-11 items-center gap-2 text-sm"
            >
              {f.status === 'uploading' ? (
                <Spinner size="sm" className="text-brand-hover" />
              ) : (
                <FileText className="text-brand-hover h-4 w-4 flex-shrink-0" aria-hidden="true" />
              )}
              <span className="text-text max-w-[240px] truncate">{f.name}</span>
              {f.status === 'uploading' && <span className="sr-only">Uploading</span>}
              {f.status === 'done' && (
                <button
                  type="button"
                  onClick={() => removeFile(f.path)}
                  className="text-text-subtle hover:text-text focus-visible:outline-brand rounded-8 ml-auto inline-flex h-11 w-11 items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
                  aria-label={`Remove ${f.name}`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              {f.status === 'error' && (
                <span className="text-danger-text-on-bg ml-auto">Not uploaded</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p id={errorId} role="alert" className="font-body text-danger-text-on-bg mt-2 text-sm">
          {error}
        </p>
      )}
    </div>
  )
}
