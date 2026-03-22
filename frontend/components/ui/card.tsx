import { Text, TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { View, type ViewProps, Platform } from 'react-native';

function Card({ className, ...props }: ViewProps & React.RefAttributes<View>) {
  return (
    <TextClassContext.Provider value="text-card-foreground">
      <View
        className={cn(
          'border-l-4 border-l-primary bg-card', // Destaque lateral Material
          'border border-border/40',
          'p-5',
          // Subtle shadow instead of heavy elevation
          Platform.select({
            android: 'elevation-1',
            ios: 'shadow-color-[#000] shadow-offset-[0_1] shadow-opacity-0.05 shadow-radius-2',
            default: 'shadow-sm',
          }),
          // Minimal extra shadow
          'shadow-black/5',
          // Sem arredondamento
          '-none',
          // Hover sutil (web)
          'transition-all duration-150',
          'hover:shadow-md hover:shadow-black/10',
          className
        )}
        {...props}
      />
    </TextClassContext.Provider>
  );
}

// Header com padding interno ajustado
function CardHeader({ className, ...props }: ViewProps & React.RefAttributes<View>) {
  return <View className={cn('-ml-1 pb-3', className)} {...props} />; // -ml para alinhar com borda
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
      className={cn('text-lg font-semibold text-foreground', 'tracking-normal', className)}
      {...props}
    />
  );
}

function CardDescription({
  className,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<Text>) {
  return (
    <Text className={cn('text-sm leading-relaxed text-muted-foreground', className)} {...props} />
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
        'mt-auto border-t border-border/40 pt-4',
        className
      )}
      {...props}
    />
  );
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
