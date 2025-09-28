# Onboarding Notification System

## Overview

The onboarding notification system provides a guided tour for new users who have just completed the onboarding process. It appears as a modal overlay above the Staff Picks section in the Discover tab and guides users through 3 key features of the app.

## Features

### 3-Step Guided Tour

1. **Step 1: Congratulations** 🎉
   - Congratulates the user on logging their first movies during setup
   - Shows the number of movies they logged during onboarding
   - Action: "Continue"

2. **Step 2: Track What You Watch** 👁️
   - Explains how to mark movies as watched using the eye icon
   - Shows the eye icon to help users identify it
   - Action: "Next"

3. **Step 3: Save Movies for Later** 🔖
   - Explains how to save movies to their library using the bookmark icon
   - Shows the bookmark icon to help users identify it
   - Action: "Got it!" (navigates to Library tab)

## Components

### OnboardingNotification.tsx
The main notification component that handles:
- 3-step progression with smooth animations
- Step indicators (1/3, 2/3, 3/3)
- Progress dots at the bottom
- Close button (X) to dismiss
- Action buttons for each step
- Navigation to Library tab on final step

### Integration in FeedScreen.tsx
- Automatically shows for new users who have watched movies during onboarding
- Appears above the Staff Picks section
- Uses user profile data to determine if user is new
- Can be dismissed and won't show again

## Usage

### Automatic Display
The notification automatically appears for users who:
- Have completed onboarding within the last 24 hours
- Have logged at least one movie during setup
- Are viewing the Discover tab (activeTab === 0)

### Manual Testing
Use the `OnboardingNotificationDemo.tsx` component to test the notification:

```tsx
import OnboardingNotificationDemo from './components/OnboardingNotificationDemo';

// In your test screen
<OnboardingNotificationDemo />
```

## Styling

The notification uses the app's design system:
- Dark theme with `#181818` background
- Accent color `#4ECDC4` for buttons and highlights
- Monospace font family for consistency
- Smooth slide-in/slide-out animations
- Semi-transparent overlay background

## Customization

### Modifying Steps
Edit the `steps` array in `OnboardingNotification.tsx`:

```tsx
const steps = [
  {
    id: 1,
    title: 'Your Custom Title',
    message: 'Your custom message',
    icon: 'your-icon-name',
    action: 'Your Action Text'
  },
  // ... more steps
];
```

### Changing Trigger Conditions
Modify the logic in `FeedScreen.tsx`:

```tsx
// In the onboarding notification useEffect
const hasWatchedMovies = userProfile?.watchedMovies && userProfile.watchedMovies.length > 0;
const isNewUser = userProfile?.joinDate && 
  new Date(userProfile.joinDate).getTime() > Date.now() - (24 * 60 * 60 * 1000);

if (hasWatchedMovies && isNewUser && activeTab === 0) {
  setShowOnboardingNotification(true);
}
```

## Technical Details

### Props
```tsx
interface OnboardingNotificationProps {
  isVisible: boolean;
  onClose: () => void;
  watchedCount: number;
}
```

### State Management
- Uses local state for step progression
- Animated values for smooth transitions
- Integrates with React Navigation for Library tab navigation

### Animation
- Fade in/out with opacity animation
- Slide down/up with translateY animation
- 300ms duration for entrance, 200ms for exit

## Future Enhancements

1. **Persistence**: Store onboarding completion status in user profile
2. **Customization**: Allow admins to customize steps via config
3. **Analytics**: Track completion rates and user engagement
4. **Localization**: Support for multiple languages
5. **Accessibility**: Add screen reader support and keyboard navigation

## Testing

1. Create a new user account
2. Complete onboarding and log some movies
3. Navigate to the Discover tab
4. The notification should appear automatically
5. Test all 3 steps and navigation
6. Test the close button functionality

## Troubleshooting

### Notification not appearing
- Check if user has `watchedMovies` in their profile
- Verify `joinDate` is within the last 24 hours
- Ensure user is on the Discover tab (activeTab === 0)

### Navigation issues
- Verify React Navigation is properly set up
- Check that 'Library' route exists in navigation stack

### Styling issues
- Ensure all required fonts are loaded
- Check that Ionicons are properly imported
- Verify color values match the design system
