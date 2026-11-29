/**
 * Unit tests for the turn-taking state machine
 * Uses fake timers for deterministic testing
 */

import { createTurnMachine, TurnConfig, TurnState, TurnEvent } from '@/lib/voice/turn-taking';

// Type guards for test assertions
function isListeningState(state: TurnState): state is Extract<TurnState, { status: 'LISTENING' }> {
  return state.status === 'LISTENING';
}

function isSendingState(state: TurnState): state is Extract<TurnState, { status: 'SENDING' }> {
  return state.status === 'SENDING';
}

function isSpeakingState(state: TurnState): state is Extract<TurnState, { status: 'SPEAKING' }> {
  return state.status === 'SPEAKING';
}

function isPausedState(state: TurnState): state is Extract<TurnState, { status: 'PAUSED' }> {
  return state.status === 'PAUSED';
}

function isErrorState(state: TurnState): state is Extract<TurnState, { status: 'ERROR' }> {
  return state.status === 'ERROR';
}

function isIdleState(state: TurnState): state is Extract<TurnState, { status: 'IDLE' }> {
  return state.status === 'IDLE';
}

// Create a fake setTimeout that matches the expected type
function createFakeSetTimeout(timers: Map<number, { callback: () => void; delay: number }>, nextTimerIdRef: { current: number }) {
  const fakeSetTimeout = ((callback: () => void, delay: number): number => {
    const id = nextTimerIdRef.current++;
    timers.set(id, { callback, delay });
    return id;
  }) as typeof setTimeout;
  
  // Add the __promisify__ property for Node.js timer compatibility
  (fakeSetTimeout as any).__promisify__ = undefined;
  
  return fakeSetTimeout;
}

describe('TurnTaking State Machine', () => {
  let config: TurnConfig;
  let machine: ReturnType<typeof createTurnMachine>;
  let clock: number;
  let timers: Map<number, { callback: () => void; delay: number }>;
  let nextTimerIdRef: { current: number };
  let stateLog: TurnState[];

  beforeEach(() => {
    clock = 0;
    timers = new Map();
    nextTimerIdRef = { current: 1 };
    stateLog = [];

    const fakeClock = () => clock;
    const fakeSetTimeout = createFakeSetTimeout(timers, nextTimerIdRef);
    const fakeClearTimeout = (id: number) => {
      timers.delete(id);
    };

    config = {
      silenceMs: 1500,
      maxEmptyRounds: 3,
      onStartListening: () => {},
      onStopListening: () => {},
      onSendText: () => {},
      onStartSpeaking: () => {},
      onStopSpeaking: () => {},
      onError: () => {},
      onStateChange: (state: TurnState) => {
        stateLog.push(state);
      },
    };

    machine = createTurnMachine(config);
    machine.__setTimers(fakeClock, fakeSetTimeout, fakeClearTimeout);
  });

  function advanceTimers(ms: number) {
    clock += ms;
    // Execute any timers that should have fired
    const toFire: Array<{ id: number; callback: () => void }> = [];
    timers.forEach((timer, id) => {
      if (timer.delay <= ms) {
        toFire.push({ id, callback: timer.callback });
      }
    });
    toFire.forEach(({ id, callback }) => {
      timers.delete(id);
      callback();
    });
  }

  function getState(): TurnState {
    return machine.getState();
  }

  function dispatch(event: TurnEvent) {
    machine.dispatch(event);
  }

  describe('Basic conversation flow', () => {
    it('starts in IDLE state', () => {
      expect(getState().status).toBe('IDLE');
    });

    it('transitions to LISTENING on startConversation', () => {
      machine.startConversation();
      expect(getState().status).toBe('LISTENING');
      const state = getState();
      expect(isListeningState(state) && state.accumulatedText === '').toBe(true);
      expect(isListeningState(state) && state.emptyRounds === 0).toBe(true);
    });

    it('accumulates speech results and sends on silence timeout', () => {
      machine.startConversation();
      
      // User says "Hello"
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello' });
      const state1 = getState();
      expect(isListeningState(state1) && state1.accumulatedText === 'Hello').toBe(true);
      expect(isListeningState(state1) && state1.emptyRounds === 0).toBe(true);

      // Silence timeout triggers send
      advanceTimers(1500);
      expect(getState().status).toBe('SENDING');
      const state2 = getState();
      expect(isSendingState(state2) && state2.text === 'Hello').toBe(true);
    });

    it('resets silence timer on interim results', () => {
      machine.startConversation();
      
      // Interim result
      dispatch({ type: 'SPEECH_RESULT', isFinal: false, text: 'Hel' });
      
      // Advance 1 second (not enough for timeout)
      advanceTimers(1000);
      
      // More interim
      dispatch({ type: 'SPEECH_RESULT', isFinal: false, text: 'Hello' });
      
      // Advance another second
      advanceTimers(1000);
      
      // Final result
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello' });
      
      // Advance past silence timeout
      advanceTimers(1500);
      
      expect(getState().status).toBe('SENDING');
    });
  });

  describe('End-of-turn detection', () => {
    it('sends immediately on recognition ended with text', () => {
      machine.startConversation();
      
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello there' });
      
      dispatch({ type: 'RECOGNITION_ENDED', hadText: true });
      
      expect(getState().status).toBe('SENDING');
      const state = getState();
      expect(isSendingState(state) && state.text === 'Hello there').toBe(true);
    });

    it('restarts listening on recognition ended without text', () => {
      machine.startConversation();
      
      dispatch({ type: 'RECOGNITION_ENDED', hadText: false });
      
      expect(getState().status).toBe('LISTENING');
      const state = getState();
      expect(isListeningState(state) && state.accumulatedText === '').toBe(true);
    });

    it('does not send if accumulated text is too short', () => {
      machine.startConversation();
      
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'a' });
      
      advanceTimers(1500);
      
      expect(getState().status).toBe('LISTENING');
    });
  });

  describe('Empty speech handling', () => {
    it('increments empty rounds on no-speech', () => {
      machine.startConversation();
      
      dispatch({ type: 'NO_SPEECH' });
      const state1 = getState();
      expect(isListeningState(state1) && state1.emptyRounds === 1).toBe(true);
      
      dispatch({ type: 'NO_SPEECH' });
      const state2 = getState();
      expect(isListeningState(state2) && state2.emptyRounds === 2).toBe(true);
      
      dispatch({ type: 'NO_SPEECH' });
      expect(getState().status).toBe('PAUSED');
      const state3 = getState();
      expect(isPausedState(state3) && state3.emptyRounds === 3).toBe(true);
    });

    it('resets empty rounds on speech', () => {
      machine.startConversation();
      
      dispatch({ type: 'NO_SPEECH' });
      dispatch({ type: 'NO_SPEECH' });
      const state1 = getState();
      expect(isListeningState(state1) && state1.emptyRounds === 2).toBe(true);
      
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello' });
      const state2 = getState();
      expect(isListeningState(state2) && state2.emptyRounds === 0).toBe(true);
    });
  });

  describe('Barge-in during speaking', () => {
    it('stops speaking and starts listening on barge-in', () => {
      // Simulate being in SPEAKING state
      machine.startConversation();
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello' });
      advanceTimers(1500); // SENDING
      dispatch({ type: 'REPLY_READY', text: 'Hi there' }); // THINKING
      dispatch({ type: 'REPLY_READY', text: 'Hi there' }); // SPEAKING (simulated)
      
      // Manually set to SPEAKING state
      // Actually we need to go through the proper flow
      machine.startConversation();
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello' });
      advanceTimers(1500); // SENDING
      dispatch({ type: 'REPLY_READY', text: 'Hi there' }); // THINKING -> SPEAKING
      
      // Now barge in
      dispatch({ type: 'BARGE_IN' });
      
      expect(getState().status).toBe('LISTENING');
      const state = getState();
      expect(isListeningState(state) && state.accumulatedText === '').toBe(true);
    });
  });

  describe('User stop', () => {
    it('stops conversation from any state', () => {
      machine.startConversation();
      dispatch({ type: 'USER_STOP' });
      expect(getState().status).toBe('IDLE');
    });

    it('sends accumulated text if user stops while listening with text', () => {
      machine.startConversation();
      dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'Hello' });
      dispatch({ type: 'USER_STOP' });
      expect(getState().status).toBe('SENDING');
      const state = getState();
      expect(isSendingState(state) && state.text === 'Hello').toBe(true);
    });

    it('clears text if user stops while listening without text', () => {
      machine.startConversation();
      dispatch({ type: 'USER_STOP' });
      expect(getState().status).toBe('IDLE');
    });
  });

  describe('Error handling', () => {
    it('transitions to ERROR on error event', () => {
      machine.startConversation();
      dispatch({ type: 'ERROR', code: 'network', message: 'Network error' });
      expect(getState().status).toBe('ERROR');
      const state = getState();
      expect(isErrorState(state) && state.message === 'Network error').toBe(true);
    });

    it('clears error on user stop', () => {
      machine.startConversation();
      dispatch({ type: 'ERROR', code: 'network', message: 'Network error' });
      dispatch({ type: 'USER_STOP' });
      expect(getState().status).toBe('IDLE');
    });
  });

  describe('Complete conversation flow', () => {
    it('handles full LISTEN -> SEND -> THINK -> SPEAK -> LISTEN cycle', () => {
      let sentText = '';
      let spokenText = '';
      
      const testConfig: TurnConfig = {
        ...config,
        onSendText: (text) => { sentText = text; },
        onStartSpeaking: (text) => { spokenText = text; },
      };
      
      const testMachine = createTurnMachine(testConfig);
      const testTimers = new Map<number, { callback: () => void; delay: number }>();
      const testNextTimerIdRef = { current: 1 };
      const testFakeSetTimeout = createFakeSetTimeout(testTimers, testNextTimerIdRef);
      
      testMachine.__setTimers(
        () => clock,
        testFakeSetTimeout,
        (id: number) => testTimers.delete(id)
      );
      
      // Start
      testMachine.startConversation();
      expect(getState().status).toBe('LISTENING');
      
      // User speaks
      testMachine.dispatch({ type: 'SPEECH_RESULT', isFinal: true, text: 'What is the capital of France?' });
      
      // Silence timeout
      advanceTimers(1500);
      expect(getState().status).toBe('SENDING');
      expect(sentText).toBe('What is the capital of France?');
      
      // Reply ready
      testMachine.dispatch({ type: 'REPLY_READY', text: 'Paris is the capital of France.' });
      expect(getState().status).toBe('THINKING');
      
      // Actually the transition should be THINKING -> SPEAKING
      // Let me check the flow again...
      // Actually after SENDING, we get REPLY_READY which goes to THINKING
      // Then we need another REPLY_READY to go to SPEAKING
      // Wait, looking at the code: SENDING -> REPLY_READY -> THINKING
      // Then THINKING -> REPLY_READY -> SPEAKING
      
      testMachine.dispatch({ type: 'REPLY_READY', text: 'Paris is the capital of France.' });
      expect(getState().status).toBe('SPEAKING');
      expect(spokenText).toBe('Paris is the capital of France.');
      
      // Speech finishes
      testMachine.dispatch({ type: 'SPEECH_FINISHED' });
      expect(getState().status).toBe('LISTENING');
    });
  });
});

// Run tests if this file is executed directly
if (require.main === module) {
  console.log('Running turn-taking tests...');
  // Jest will handle test execution
}