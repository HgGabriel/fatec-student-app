import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Camera } from 'lucide-react-native';
import { Student } from '@/types/student';

interface ProfileHeaderProps {
  student: Student;
  onEditPhoto: () => void;
}

export function ProfileHeader({ student, onEditPhoto }: ProfileHeaderProps) {
  return (
    <View className="mb-6 w-full overflow-hidden rounded-3xl border border-border/40 bg-card shadow-sm">
      {/* Sleek Flat Cover Banner in subtle primary color */}
      <View className="h-28 w-full bg-primary/5 dark:bg-primary/10" />

      {/* Profile Details Container */}
      <View className="flex-col items-center px-6 pb-6 md:flex-row md:items-end md:gap-6 -mt-14 md:-mt-16">
        {/* Avatar Container */}
        <View className="relative">
          <View className="h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-muted shadow-sm">
            {/* Actual Image or Letter Placeholder */}
            {student.profilePhoto ? (
              <Image
                source={{ uri: student.profilePhoto }}
                className="absolute inset-0 w-full h-full"
                contentFit="cover"
              />
            ) : (
              <View className="h-full w-full items-center justify-center bg-muted">
                <Text className="text-4xl font-bold text-muted-foreground">{student.name.charAt(0)}</Text>
              </View>
            )}
          </View>

          {/* Edit Badge */}
          <Pressable
            onPress={onEditPhoto}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full border-2 border-card bg-[#B20000] shadow-sm"
          >
            <Camera size={16} color="white" />
          </Pressable>
        </View>

        {/* Name, Course and RA details */}
        <View className="mt-4 items-center md:mt-0 md:items-start md:flex-1 md:pb-1">
          <Text className="text-xl md:text-2xl font-bold text-foreground text-center md:text-left">
            {student.name}
          </Text>
          <Text className="text-sm font-semibold text-primary mt-1 text-center md:text-left">
            {student.courseName || 'Estudante Fatec'}
          </Text>
          <Text className="text-xs text-muted-foreground mt-1 text-center md:text-left">
            Matrícula ativa · RA: {student.ra}
          </Text>
        </View>
      </View>
    </View>
  );
}
