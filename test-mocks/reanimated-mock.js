// Al posto di «react-native-reanimated/mock». expo-router/testing-library ridefinisce il modulo
// con una factory che richiede quel percorso: deve essere un file DIVERSO da quello del modulo,
// e prendere il finto «vero», altrimenti richiama se stesso.
module.exports = jest.requireActual('./reanimated.js');
