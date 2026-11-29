/**
 * Turn-taking state machine for continuous hands-free voice conversation
 * 
 * This is a pure, testable state machine with injectable timers.
 * It handles the complete conversation flow: LISTEN -> SEND -> THINK -> SPEAK -> LISTEN
 */

export type TurnEvent =
  | { type: 'SPEECH_RESULT'; isFinal: boolean; text: string }
  | { type: 'SILENCE_TIMEOUT' }
  | { type: 'RECOGNITION_ENDED'; hadText: boolean }
  | { type: 'NO_SPEECH' }
  | { type: 'REPLY_READY'; text: string }
  | { type: 'SPEECH_FINISHED' }
  | { type: 'USER_STOP' }
  | { type: 'ERROR'; code: string; message: string }
  | { type: 'BARGE_IN' };

export type TurnAction =
  | { type: 'START_LISTENING' }
  | { type: 'STOP_LISTENING' }
  | { type: 'SEND_TEXT'; text: string }
  | { type: 'START_SPEAKING'; text: string }
  | { type: 'STOP_SPEAKING' }
  | { type: 'RESTART_SILENCE_TIMER' }
  | { type: 'CLEAR_ACCUMULATED_TEXT' }
  | { type: 'INCREMENT_EMPTY_ROUNDS' }
  | { type: 'RESET_EMPTY_ROUNDS' }
  | { type: 'SET_ERROR'; message: string }
  | { type: 'CLEAR_ERROR' };

export type TurnState =
  | { status: 'IDLE' }
  | { status: 'LISTENING'; accumulatedText: string; emptyRounds: number; silenceTimerId: ReturnType<typeof setTimeout> | null }
  | { status: 'SENDING'; text: string }
  | { status: 'THINKING' }
  | { status: 'SPEAKING'; text: string }
  | { status: 'ERROR'; message: string }
  | { status: 'PAUSED'; emptyRounds: number };

export interface TurnConfig {
  silenceMs: number;
  maxEmptyRounds: number;
  onStartListening: () => void;
  onStopListening: () => void;
  onSendText: (text: string) => void;
  onStartSpeaking: (text: string) => void;
  onStopSpeaking: () => void;
  onError: (message: string) => void;
  onStateChange: (state: TurnState) => void;
}

function isListeningState(state: TurnState): state is Extract<TurnState, { status: 'LISTENING' }> {
  return state.status === 'LISTENING';
}

function isIdleState(state: TurnState): state is Extract<TurnState, { status: 'IDLE' }> {
  return state.status === 'IDLE';
}

function isSendingState(state: TurnState): state is Extract<TurnState, { status: 'SENDING' }> {
  return state.status === 'SENDING';
}

function isThinkingState(state: TurnState): state is Extract<TurnState, { status: 'THINKING' }> {
  return state.status === 'THINKING';
}

function isSpeakingState(state: TurnState): state is Extract<TurnState, { status: 'SPEAKING' }> {
  return state.status === 'SPEAKING';
}

function isErrorState(state: TurnState): state is Extract<TurnState, { status: 'ERROR' }> {
  return state.status === 'ERROR';
}

function isPausedState(state: TurnState): state is Extract<TurnState, { status: 'PAUSED' }> {
  return state.status === 'PAUSED';
}

export function createTurnMachine(config: TurnConfig) {
  let state: TurnState = { status: 'IDLE' };
  let silenceTimerId: ReturnType<typeof setTimeout> | null = null;
  let clock = Date.now;
  let setTimeoutFn = setTimeout;
  let clearTimeoutFn = clearTimeout;

  // For testing - allow injecting fake timers
  function setTimers(testClock: () => number, testSetTimeout: typeof setTimeout, testClearTimeout: typeof clearTimeout) {
    clock = testClock;
    setTimeoutFn = testSetTimeout;
    clearTimeoutFn = testClearTimeout;
  }

  function clearSilenceTimer() {
    if (silenceTimerId !== null) {
      clearTimeoutFn(silenceTimerId);
      silenceTimerId = null;
    }
  }

  function startSilenceTimer() {
    clearSilenceTimer();
    silenceTimerId = setTimeoutFn(() => {
      dispatch({ type: 'SILENCE_TIMEOUT' });
    }, config.silenceMs);
  }

  function transition(newState: TurnState) {
    state = newState;
    config.onStateChange(state);
  }

  function dispatch(event: TurnEvent) {
    switch (state.status) {
      case 'IDLE':
        handleIdle(event);
        break;
      case 'LISTENING':
        handleListening(event, state);
        break;
      case 'SENDING':
        handleSending(event);
        break;
      case 'THINKING':
        handleThinking(event);
        break;
      case 'SPEAKING':
        handleSpeaking(event, state);
        break;
      case 'ERROR':
        handleError(event);
        break;
      case 'PAUSED':
        handlePaused(event, state);
        break;
    }
  }

  function handleIdle(event: TurnEvent) {
    switch (event.type) {
      case 'USER_STOP':
        // Already idle, nothing to do
        break;
      case 'ERROR':
        transition({ status: 'ERROR', message: event.message });
        config.onError(event.message);
        break;
      default:
        // Ignore other events in idle
        break;
    }
  }

  function handleListening(event: TurnEvent, listeningState: Extract<TurnState, { status: 'LISTENING' }>) {
    switch (event.type) {
      case 'SPEECH_RESULT':
        if (event.isFinal) {
          const newText = listeningState.accumulatedText + (listeningState.accumulatedText ? ' ' : '') + event.text;
          const newState: Extract<TurnState, { status: 'LISTENING' }> = {
            status: 'LISTENING',
            accumulatedText: newText,
            emptyRounds: 0,
            silenceTimerId: listeningState.silenceTimerId
          };
          transition(newState);
          config.onSendText(newText);
          // Don't stop listening yet - wait for silence
        } else {
          // Interim result - restart silence timer
          startSilenceTimer();
        }
        break;
        
      case 'SILENCE_TIMEOUT':
        if (listeningState.accumulatedText.trim().length >= 2) {
          // Stop listening and send the accumulated text
          clearSilenceTimer();
          config.onStopListening();
          transition({ status: 'SENDING', text: listeningState.accumulatedText.trim() });
        } else {
          // Not enough text, restart listening
          startSilenceTimer();
        }
        break;
        
      case 'RECOGNITION_ENDED':
        if (event.hadText && listeningState.accumulatedText.trim().length >= 2) {
          clearSilenceTimer();
          config.onStopListening();
          transition({ status: 'SENDING', text: listeningState.accumulatedText.trim() });
        } else {
          // No meaningful text, restart listening
          startSilenceTimer();
        }
        break;
        
      case 'NO_SPEECH':
        const newEmptyRounds = listeningState.emptyRounds + 1;
        if (newEmptyRounds >= config.maxEmptyRounds) {
          clearSilenceTimer();
          config.onStopListening();
          transition({ status: 'PAUSED', emptyRounds: newEmptyRounds });
        } else {
          const newState: Extract<TurnState, { status: 'LISTENING' }> = {
            status: 'LISTENING',
            accumulatedText: listeningState.accumulatedText,
            emptyRounds: newEmptyRounds,
            silenceTimerId: listeningState.silenceTimerId
          };
          transition(newState);
          startSilenceTimer(); // Restart listening
        }
        break;
        
      case 'USER_STOP':
        clearSilenceTimer();
        config.onStopListening();
        if (listeningState.accumulatedText.trim().length >= 2) {
          transition({ status: 'SENDING', text: listeningState.accumulatedText.trim() });
        } else {
          transition({ status: 'IDLE' });
        }
        break;
        
      case 'ERROR':
        clearSilenceTimer();
        transition({ status: 'ERROR', message: event.message });
        config.onError(event.message);
        break;
        
      case 'BARGE_IN':
        // Stop current speech and start listening
        config.onStopSpeaking();
        clearSilenceTimer();
        config.onStopListening();
        transition({ status: 'LISTENING', accumulatedText: '', emptyRounds: 0, silenceTimerId: null });
        startSilenceTimer();
        config.onStartListening();
        break;
    }
  }

  function handleSending(event: TurnEvent) {
    // Text has been sent, now waiting for reply
    if (event.type === 'REPLY_READY') {
      transition({ status: 'THINKING' });
    } else if (event.type === 'ERROR') {
      transition({ status: 'ERROR', message: event.message });
      config.onError(event.message);
    }
  }

  function handleThinking(event: TurnEvent) {
    if (event.type === 'REPLY_READY') {
      transition({ status: 'SPEAKING', text: event.text });
      config.onStartSpeaking(event.text);
    } else if (event.type === 'ERROR') {
      transition({ status: 'ERROR', message: event.message });
      config.onError(event.message);
    }
  }

  function handleSpeaking(event: TurnEvent, speakingState: Extract<TurnState, { status: 'SPEAKING' }>) {
    switch (event.type) {
      case 'SPEECH_FINISHED':
        transition({ status: 'LISTENING', accumulatedText: '', emptyRounds: 0, silenceTimerId: null });
        // Small delay before starting to listen again to avoid feedback
        setTimeoutFn(() => {
          startSilenceTimer();
          config.onStartListening();
        }, 400);
        break;
        
      case 'BARGE_IN':
        config.onStopSpeaking();
        transition({ status: 'LISTENING', accumulatedText: '', emptyRounds: 0, silenceTimerId: null });
        startSilenceTimer();
        config.onStartListening();
        break;
        
      case 'ERROR':
        transition({ status: 'ERROR', message: event.message });
        config.onError(event.message);
        break;
    }
  }

  function handleError(event: TurnEvent) {
    if (event.type === 'USER_STOP') {
      transition({ status: 'IDLE' });
    }
  }

  function handlePaused(event: TurnEvent, pausedState: Extract<TurnState, { status: 'PAUSED' }>) {
    if (event.type === 'USER_STOP') {
      transition({ status: 'IDLE' });
    }
  }

  // Public API
  return {
    getState: () => state,
    dispatch,
    startConversation: () => {
      if (state.status === 'IDLE' || state.status === 'ERROR' || state.status === 'PAUSED') {
        transition({ status: 'LISTENING', accumulatedText: '', emptyRounds: 0, silenceTimerId: null });
        startSilenceTimer();
        config.onStartListening();
      }
    },
    stopConversation: () => {
      clearSilenceTimer();
      config.onStopListening();
      config.onStopSpeaking();
      dispatch({ type: 'USER_STOP' });
    },
    bargeIn: () => {
      dispatch({ type: 'BARGE_IN' });
    },
    // For testing
    __setTimers: setTimers,
    __getSilenceTimerId: () => silenceTimerId,
  };
}

export type TurnMachine = ReturnType<typeof createTurnMachine>;