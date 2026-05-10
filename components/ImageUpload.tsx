'use client'

import { useRef, useState, ChangeEvent, DragEvent } from 'react'

interface ImageUploadProps {
  onImageUploaded: (file: File, imageUrl: string) => void
}

type UploadState = 'idle' | 'uploading' | 'analyzing' | 'result'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png']

export default function ImageUpload({ onImageUploaded }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<UploadState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return 'Only JPG and PNG images are allowed'
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`
    }
    return null
  }

  const processFile = (file: File) => {
    setError(null)
    const validationError = validateFile(file)
    if (validationError) {
      setError(validationError)
      setIsDragging(false)
      return
    }

    setState('uploading')
    setUploadProgress(0)

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 50)

    const reader = new FileReader()
    reader.onload = (event) => {
      clearInterval(progressInterval)
      setUploadProgress(100)
      const imageUrl = event.target?.result as string
      setPreview(imageUrl)
      setState('analyzing')
      
      setTimeout(() => {
        onImageUploaded(file, imageUrl)
        setState('result')
        setUploadProgress(0)
      }, 500)
    }
    reader.onerror = () => {
      clearInterval(progressInterval)
      setError('Failed to read image file')
      setState('idle')
      setUploadProgress(0)
      setIsDragging(false)
    }
    reader.readAsDataURL(file)
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    processFile(file)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const file = e.dataTransfer.files?.[0]
    if (!file) return
    processFile(file)
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleReset = () => {
    setState('idle')
    setPreview(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  if (state === 'result' && preview) {
    return null
  }

  return (
    <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Image Analysis
        </h2>
      
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png"
        onChange={handleFileChange}
        className="hidden"
      />

      {state === 'idle' && (
        <div
          onClick={handleClick}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            border-2 border-dashed rounded-xl p-12 text-center cursor-pointer
            transition-all duration-300 ease-out relative overflow-hidden
            ${isDragging 
              ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_30px_rgba(0,217,255,0.5)] scale-[1.02] neon-glow' 
              : 'border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-500/5 hover:shadow-[0_0_20px_rgba(0,217,255,0.4)] hover:scale-[1.01]'
            }
          `}
        >
          {isDragging && (
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 via-cyan-400/20 to-cyan-500/20 animate-pulse" />
          )}
          <div className="relative flex flex-col items-center gap-4">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center border transition-all duration-300 ${
              isDragging 
                ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_rgba(0,217,255,0.4)]' 
                : 'bg-cyan-500/10 border-cyan-500/20'
            }`}>
              <svg className={`w-10 h-10 text-cyan-400 transition-transform duration-300 ${isDragging ? 'scale-110' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-white font-semibold mb-1">
                {isDragging ? 'Drop image here' : 'Upload Image'}
              </p>
              <p className="text-sm text-text-muted">
                {isDragging ? 'Release to upload' : 'Drag & drop or click to browse • JPG or PNG, max 10MB'}
              </p>
            </div>
          </div>
        </div>
      )}

      {state === 'uploading' && (
        <div className="border-2 border-dashed border-cyan-500/50 rounded-xl p-12 text-center bg-gradient-to-br from-cyan-500/5 to-cyan-500/10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-cyan-400/5 to-cyan-500/10 animate-pulse"></div>
          <div className="relative flex flex-col items-center gap-6">
            <div className="w-20 h-20 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-500/30 shadow-[0_0_20px_rgba(0,217,255,0.4)]">
              <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <div className="w-full max-w-xs">
              <p className="text-white font-semibold mb-3">Uploading...</p>
              <div className="w-full bg-slate-800/60 rounded-full h-2.5 overflow-hidden border border-slate-700/50">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 via-cyan-400 to-cyan-500 transition-all duration-300 rounded-full animate-pulse"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-text-muted mt-2 font-mono">{uploadProgress}%</p>
            </div>
          </div>
        </div>
      )}

      {state === 'analyzing' && (
        <div className="border-2 border-dashed border-cyan-400/50 rounded-xl p-12 text-center bg-gradient-to-br from-cyan-500/5 to-cyan-500/10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-cyan-400/10 to-cyan-500/10 animate-pulse" />
          <div className="relative flex flex-col items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-400/30 relative shadow-[0_0_20px_rgba(0,217,255,0.4)]">
              <svg className="w-10 h-10 text-cyan-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <div className="absolute inset-0 rounded-full bg-cyan-400/20 animate-ping"></div>
            </div>
            <div>
              <p className="text-white font-semibold mb-1">Analyzing with AI...</p>
              <p className="text-xs text-text-muted/80">Processing image intelligence</p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 p-4 bg-red-950/30 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
