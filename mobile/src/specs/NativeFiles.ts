import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /** Asks where to keep a zip and writes it there: `names[i]` holds `texts[i]`. False when the person closes the picker. */
  saveZip(name: string, names: string[], texts: string[]): Promise<boolean>;
}

/** Null where there is no native side (tests). */
export default TurboModuleRegistry.get<Spec>('Files');
