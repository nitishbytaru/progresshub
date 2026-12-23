import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /** Plays a clip by name: to_fit or to_x. Silent when the phone is on silent or vibrate. */
  play(name: string): void;
  /** Keeps the screen on, for the plank timer. It turns off by itself again when the app closes. */
  keepAwake(on: boolean): void;
}

/** Null where there is no native side (tests). */
export default TurboModuleRegistry.get<Spec>('Sounds');
