import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export const pageOf = (event: NativeSyntheticEvent<NativeScrollEvent>, width: number) => Math.round(event.nativeEvent.contentOffset.x / width);
