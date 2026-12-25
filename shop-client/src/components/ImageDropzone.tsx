'use client'

import { useEffect, useRef, useState } from 'react'

interface ImageDropzoneProps {
  name?: string
  label?: string
  initialImageUrl?: string | null
  helperText?: string
  maxSizeMB?: number
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ImageDropzone({
  name = 'image',
  label = 'Product Image',
  initialImageUrl = null,
  helperText = 'PNG, JPG, WEBP up to 10MB',
  maxSizeMB = 10,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragCounterRef = useRef(0)

  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const applyFile = (file: File | null) => {
    setError(null)
    if (!file) {
      setSelectedFile(null)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, or WEBP).')
      return
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`Image is too large (${formatFileSize(file.size)}). Max allowed size is ${maxSizeMB} MB.`)
      return
    }

    // Sync dropped file into the actual <input type="file"> so Server Action FormData receives it
    if (inputRef.current) {
      try {
        const dt = new DataTransfer()
        dt.items.add(file)
        inputRef.current.files = dt.files
      } catch {
        setError('Could not attach dropped image. Please click to choose a file instead.')
        return
      }
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const nextPreview = URL.createObjectURL(file)
    setSelectedFile(file)
    setPreviewUrl(nextPreview)
  }

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy'
    }
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1)
    if (dragCounterRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current = 0
    setIsDragging(false)

    const droppedFile = e.dataTransfer?.files?.[0] ?? null
    if (!droppedFile) {
      setError('No image file detected. Please drop an image from your device.')
      return
    }
    applyFile(droppedFile)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    if (!file) return
    applyFile(file)
  }

  const displayedPreview = previewUrl || initialImageUrl

  return (
    <div className="space-y-2">
      <label htmlFor={name} className="block text-sm font-medium text-slate-300">
        {label}
      </label>

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer select-none ${
          isDragging
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-slate-700 bg-slate-950/50 hover:border-slate-500 hover:bg-slate-800/40'
        }`}
      >
        <input
          ref={inputRef}
          id={name}
          type="file"
          name={name}
          accept="image/*"
          onChange={handleInputChange}
          className="sr-only"
        />

        {displayedPreview ? (
          <div className="flex flex-col sm:flex-row items-center gap-4 text-left">
            <img
              src={displayedPreview}
              alt="Product preview"
              className="w-24 h-24 object-cover rounded-lg border border-slate-700 shrink-0"
            />
            <div className="flex-1 min-w-0 text-center sm:text-left">
              {selectedFile ? (
                <>
                  <p className="text-sm font-semibold text-emerald-300 truncate">
                    Ready to upload: {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </>
              ) : (
                <p className="text-sm font-medium text-slate-300">
                  Current product image
                </p>
              )}
              <p className="text-xs text-slate-500 mt-1.5">
                {isDragging
                  ? 'Drop image here to replace'
                  : 'Drag & drop another image or click to replace'}
              </p>
            </div>
            {selectedFile && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  applyFile(null)
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-500/40 bg-red-950/40 text-red-200 hover:bg-red-900/60 shrink-0"
              >
                Remove
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1.5 pointer-events-none">
            <svg
              className={`mx-auto h-9 w-9 ${isDragging ? 'text-amber-300' : 'text-slate-500'}`}
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
              />
            </svg>
            <p className={`text-sm font-medium ${isDragging ? 'text-amber-200' : 'text-slate-200'}`}>
              {isDragging ? 'Drop your image here!' : 'Click or drag & drop image to upload'}
            </p>
            <p className="text-xs text-slate-400">{helperText}</p>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-300 bg-red-950/50 border border-red-500/40 rounded-md px-3 py-2">
          {error}
        </p>
      )}
    </div>
  )
}
