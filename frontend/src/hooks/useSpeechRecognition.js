import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Wraps the browser's SpeechRecognition API to capture a live, continuously
 * updating transcript while the user answers a question out loud.
 * Falls back gracefully (isSupported=false) on browsers without support,
 * e.g. Firefox — callers should offer a text-input fallback in that case.
 */
export function useSpeechRecognition() {
  const recognitionRef = useRef(null);
  const [isSupported, setIsSupported] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const finalTranscriptRef = useRef('');

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += `${text} `;
        } else {
          interim += text;
        }
      }
      setTranscript(finalTranscriptRef.current.trim());
      setInterimTranscript(interim);
    };

    recognition.onerror = (event) => {
      if (event.error !== 'no-speech') {
        console.error('[speech recognition] error:', event.error);
      }
    };

    recognition.onend = () => {
      // Auto-restart if we're still supposed to be recording (handles browser timeouts)
      if (isRecordingRef.current) {
        try { recognition.start(); } catch { /* already starting */ }
      }
    };

    recognitionRef.current = recognition;
    return () => recognition.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isRecordingRef = useRef(false);
  useEffect(() => { isRecordingRef.current = isRecording; }, [isRecording]);

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    finalTranscriptRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setIsRecording(true);
    try { recognitionRef.current.start(); } catch { /* already started */ }
  }, []);

  const stop = useCallback(() => {
    setIsRecording(false);
    recognitionRef.current?.stop();
  }, []);

  const reset = useCallback(() => {
    finalTranscriptRef.current = '';
    setTranscript('');
    setInterimTranscript('');
  }, []);

  return { isSupported, isRecording, transcript, interimTranscript, start, stop, reset };
}

/** Speaks a question aloud using the browser's SpeechSynthesis, choosing a voice by avatar gender. */
export function speakQuestion(text, avatar = 'female', onEnd) {
  if (!window.speechSynthesis) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find((v) =>
    avatar === 'male'
      ? /male|david|daniel|mark/i.test(v.name)
      : /female|zira|samantha|susan|victoria/i.test(v.name)
  );
  if (preferred) utterance.voice = preferred;
  utterance.rate = 1;
  utterance.pitch = avatar === 'male' ? 0.95 : 1.05;
  utterance.onend = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}
