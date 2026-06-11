import Voice from '@react-native-community/voice';
import { Platform, PermissionsAndroid, Alert } from 'react-native';

class VoiceService {
  constructor() {
    this._isAvailable = false;
    this._isListening = false;
    this._onResult = null;
    this._onError = null;

    Voice.onSpeechResults = this._onSpeechResults.bind(this);
    Voice.onSpeechError = this._onSpeechError.bind(this);
    Voice.onSpeechEnd = this._onSpeechEnd.bind(this);
  }

  async requestPermissions() {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Quyền truy cập microphone',
            message: 'VoiceExpense cần quyền microphone để nhập chi tiêu bằng giọng nói.',
            buttonPositive: 'Cho phép',
            buttonNegative: 'Từ chối',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch {
        return false;
      }
    }
    // iOS permissions handled by Info.plist
    return true;
  }

  async init() {
    try {
      this._isAvailable = await Voice.isAvailable();
      return this._isAvailable;
    } catch {
      this._isAvailable = false;
      return false;
    }
  }

  _onSpeechResults(e) {
    if (e.value && e.value.length > 0 && this._onResult) {
      this._onResult(e.value[0]);
    }
  }

  _onSpeechError(e) {
    if (this._onError) {
      this._onError(e.error?.message || 'Speech recognition error');
    }
  }

  _onSpeechEnd() {
    this._isListening = false;
  }

  async startListening(locale = 'vi-VN') {
    if (this._isListening) return;
    try {
      this._isListening = true;
      await Voice.start(locale);
    } catch (err) {
      this._isListening = false;
      throw err;
    }
  }

  async startStreaming(locale, onResult, onError) {
    this._onResult = onResult;
    this._onError = onError;
    await this.startListening(locale);
  }

  async stopListening() {
    try {
      await Voice.stop();
    } catch {
      // ignore stop errors
    }
    this._isListening = false;
  }

  async destroy() {
    this._isListening = false;
    this._onResult = null;
    this._onError = null;
    try {
      await Voice.destroy();
    } catch {
      // ignore destroy errors
    }
  }

  get isListening() {
    return this._isListening;
  }

  get isAvailable() {
    return this._isAvailable;
  }
}

const voiceService = new VoiceService();
export default voiceService;
