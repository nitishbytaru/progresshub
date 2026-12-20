import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /** Plays a clip by name: to_fit or to_x. Silent when the phone is on silent or vibrate. */
  play(name: string): void;
}

/** Null where there is no native side (tests). */
export default TurboModuleRegistry.get<Spec>('Sounds');
