import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';

/**
 * Registra componentes de terceiros no NativeWind (react-native-css-interop).
 *
 * Por padrão o css-interop só converte `className` -> `style` para os
 * componentes nativos do React Native (View, Text, a Image do 'react-native',
 * Pressable, etc.). O `Image` do `expo-image` é uma referência diferente e NÃO
 * está nessa lista, então qualquer `className` aplicada nele é silenciosamente
 * descartada no nativo: a imagem fica sem width/height (0x0) e aparece em branco
 * — mesmo com uma URL válida.
 *
 * Como o `Image` do 'expo-image' é a mesma referência importada em todo o app,
 * registrar uma única vez aqui faz o `className` voltar a funcionar em todas as
 * telas (foto de perfil em HeaderRight, ProfileHeader, CustomDrawerContent,
 * avatar, carrossel de notícias, etc.).
 *
 * Importado por efeito colateral em `app/_layout.tsx`.
 */
cssInterop(Image, { className: { target: 'style' } });
