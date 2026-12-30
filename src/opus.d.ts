declare module 'opus-recorder' {
  interface Options { encoderPath: string; numberOfChannels?: number; encoderSampleRate?: number; encoderApplication?: number; streamPages?: boolean; maxFramesPerPage?: number; mediaTrackConstraints?: MediaTrackConstraints | boolean }
  export default class Recorder {
    constructor(o: Options)
    static isRecordingSupported(): boolean
    start(): Promise<void>
    stop(): Promise<void>
    close(): Promise<void>
    ondataavailable: (data: Uint8Array) => void
  }
}
