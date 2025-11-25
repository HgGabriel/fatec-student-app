import { Text, TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { View, type ViewProps, Platform } from 'react-native';

function Card({ className, ...props }: ViewProps & React.RefAttributes<View>) {
  return (
    <TextClassContext.Provider value="text-card-foreground">
      <View
        className={cn(
          'bg-card border-l-4 border-l-primary', // Destaque lateral Material
          'border-t border-t-border/50',
          'p-5',
          // Elevation Material Design (Android/iOS)
          Platform.select({
            android: 'elevation-6',
            ios: 'shadow-color-[#000] shadow-offset-[0_3] shadow-opacity-0.16 shadow-radius-6',
            default: 'shadow-lg',
          }),
          // Sombra extra para profundidade
          'shadow-black/20',
          // Sem arredondamento
          'rounded-none',
          // Hover sutil (web)
          'transition-all duration-150',
          'hover:elevation-8 hover:shadow-xl hover:shadow-black/30',
          className
        )}
        {...props}
      />
    </TextClassContext.Provider>
  );
}

// Header com padding interno ajustado
function CardHeader({ className, ...props }: ViewProps & React.RefAttributes<View>) {
  return <View className={cn('pb-3 -ml-1', className)} {...props} />; // -ml para alinhar com borda
}

// Título com peso Material (500–700)
function CardTitle({
  className,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<Text>) {
  return (
    <Text
      role="heading"
      aria-level={3}
      className={cn(
        'text-lg font-semibold text-foreground',
        'tracking-normal',
        className
      )}
      {...props}
    />
  );
}

function CardDescription({
  className,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<Text>) {
  return (
    <Text
      className={cn(
        'text-sm text-muted-foreground leading-relaxed',
        className
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: ViewProps & React.RefAttributes<View>) {
  return <View className={cn('pt-1', className)} {...props} />;
}

function CardFooter({ className, ...props }: ViewProps & React.RefAttributes<View>) {
  return (
    <View
      className={cn(
        'flex flex-row items-center justify-between',
        'pt-4 mt-auto border-t border-border/40',
        className
      )}
      {...props}
    />
  );
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };