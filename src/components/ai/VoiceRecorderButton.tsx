import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Square } from 'lucide-react'
import { cn } from '../../lib/utils'

interface VoiceRecorderButtonProps {
  onTranscript: (text: string) => void
  onRecordingStart?: () => void
  onRecordingChange?: (isRecording: boolean) => void
  onError?: (errorMessage: string) => void
  disabled?: boolean
  className?: string
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function VoiceRecorderButton({
  onTranscript,
  onRecordingStart,
  onRecordingChange,
  onError,
  disabled = false,
  className,
}: VoiceRecorderButtonProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [recordDuration, setRecordDuration] = useState(0)
  const [permissionDenied, setPermissionDenied] = useState(false)

  const recognitionRef = useRef<any>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }

    if (recognitionRef.current) {
      try {
        if (typeof recognitionRef.current.abort === 'function') {
          recognitionRef.current.abort()
        } else {
          recognitionRef.current.stop()
        }
      } catch {}
      recognitionRef.current = null
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop()
      } catch {}
      mediaRecorderRef.current = null
    }

    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      } catch {}
      mediaStreamRef.current = null
    }

    setIsRecording(false)
    onRecordingChange?.(false)
  }, [onRecordingChange])

  useEffect(() => {
    return () => {
      stopRecording()
    }
  }, [stopRecording])

  const startTimer = () => {
    setRecordDuration(0)
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = window.setInterval(() => {
      setRecordDuration((d) => d + 1)
    }, 1000)
  }

  const startRecording = async () => {
    if (disabled || isRecording) return
    setPermissionDenied(false)
    audioChunksRef.current = []

    // Notify parent to snapshot current input before voice begins
    onRecordingStart?.()

    // 1. Try Web Speech API for real-time speech-to-text
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition()
        recognition.lang = 'en-US'
        recognition.interimResults = true
        recognition.continuous = false
        recognition.maxAlternatives = 1

        recognition.onstart = () => {
          setIsRecording(true)
          onRecordingChange?.(true)
          startTimer()
        }

        // Canonical non-duplicating onresult handler
        recognition.onresult = (event: any) => {
          let finalTranscript = ''
          let interimTranscript = ''

          for (let i = 0; i < event.results.length; ++i) {
            const result = event.results[i]
            if (result.isFinal) {
              finalTranscript += result[0].transcript + ' '
            } else {
              interimTranscript += result[0].transcript
            }
          }

          const combined = (finalTranscript + interimTranscript).trim()
          if (combined) {
            onTranscript(combined)
          }
        }

        recognition.onerror = async (event: any) => {
          const err = event.error || ''
          // If no speech was detected, gracefully stop without error popup
          if (err === 'no-speech') {
            stopRecording()
            return
          }

          if (err === 'not-allowed' || err === 'service-not-allowed') {
            setPermissionDenied(true)
            stopRecording()
            onError?.('Microphone access denied. Please allow microphone permission in your browser settings.')
            return
          }

          // Abort without cascading fallback on user cancel
          if (err === 'aborted') {
            stopRecording()
            return
          }

          console.warn('SpeechRecognition error, attempting MediaRecorder fallback:', err)
          stopRecording()
          await startMediaRecorderFallback()
        }

        recognition.onend = () => {
          stopRecording()
        }

        recognitionRef.current = recognition
        recognition.start()
        return
      } catch (err: any) {
        console.warn('SpeechRecognition start failed, falling back to MediaRecorder:', err)
      }
    }

    // 2. MediaRecorder Fallback with hardware echo cancellation
    await startMediaRecorderFallback()
  }

  const startMediaRecorderFallback = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onError?.('Audio recording is not supported in this browser.')
      return
    }

    try {
      // Enable hardware echo cancellation & noise suppression
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      mediaStreamRef.current = stream

      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop())
          mediaStreamRef.current = null
        }

        if (audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
          await sendAudioToBackend(audioBlob)
        }
      }

      recorder.start()
      setIsRecording(true)
      onRecordingChange?.(true)
      startTimer()
    } catch (err: any) {
      console.error('MediaRecorder error:', err)
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionDenied(true)
        onError?.('Microphone permission was denied. Please allow access in browser settings.')
      } else {
        onError?.('Could not access microphone.')
      }
      stopRecording()
    }
  }

  const sendAudioToBackend = async (blob: Blob) => {
    try {
      const formData = new FormData()
      formData.append('audio', blob, 'recording.webm')

      const resp = await fetch('/api/ai/transcribe', {
        method: 'POST',
        body: formData,
      })

      if (resp.ok) {
        const data = await resp.json()
        if (data.text) {
          onTranscript(data.text)
        }
      }
    } catch (err) {
      console.warn('Audio upload transcription error:', err)
    }
  }

  return (
    <div className="relative inline-flex items-center">
      {isRecording ? (
        <button
          type="button"
          onClick={stopRecording}
          aria-label="Stop recording voice query"
          className={cn(
            'inline-flex items-center gap-2 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-rose-600/30 transition-all duration-200 animate-pulse hover:bg-rose-700 active:scale-95',
            className,
          )}
        >
          <Square size={12} className="fill-white" />
          <span>Listening {formatDuration(recordDuration)}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={startRecording}
          disabled={disabled}
          title={permissionDenied ? 'Microphone blocked - check browser permissions' : 'Speak your question'}
          aria-label="Start voice input"
          className={cn(
            'relative flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-600 active:scale-95 disabled:pointer-events-none disabled:opacity-40',
            permissionDenied && 'border-amber-300 text-amber-600 bg-amber-50',
            className,
          )}
        >
          {permissionDenied ? <MicOff size={15} /> : <Mic size={15} />}
        </button>
      )}
    </div>
  )
}
