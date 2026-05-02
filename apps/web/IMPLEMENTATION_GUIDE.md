# Phase 1 Doku-Modul Implementation Guide

## Overview

The Phase 1 Doku-Modul (Care Documentation Module) is a complete mobile-first healthcare application built with Next.js 15, React 19, and Tailwind CSS. It provides nurses (Pflegekräfte) with offline-first capabilities, real-time sync status, and comprehensive error recovery.

## Architecture

### Component Hierarchy

```
Screens (Full-page components)
├── DailySchedule (Tour list and status)
├── TourDetail (Patient visit detail)
├── DocumentationEditor (Care documentation)
└── PatientList (Master data/Stammdaten)

Organisms (Complex, domain-specific components)
├── TourCard (Task card for daily schedule)
├── PatientCard (Patient information card)
├── SyncErrorModal (Error recovery modal)
├── ConfirmModal (Confirmation dialog)
└── FormExample (Validation pattern demonstration)

Molecules (Combinations of atoms)
├── Card (Container with header/content/footer)
├── Modal (Dialog container)
└── Form (Form wrapper)

Atoms (Single, reusable UI elements)
├── Button (All button variants)
├── Badge (Status and info badges)
├── Input (Text input with validation)
└── StatusBadge (Status indicator)
```

### State Management

**Global State:**
- `useSchedule`: Daily task list and management
- `usePatients`: Patient master data
- `useOfflineSync`: Offline sync status and error handling
- `useDocumentation`: Care documentation entries and templates
- `useTourDetail`: Active visit state and timing

**Form State:**
- `useFormValidation`: Form validation, touched state, and error handling

## Key Features

### 1. Offline-First Architecture

The application works completely offline and automatically syncs when connectivity is restored.

**Implementation:**
- `useOfflineSync` hook manages sync queue and online status
- Service worker handles offline detection
- IndexedDB for local data persistence

**Error Recovery:**
- Network errors trigger `SyncErrorModal`
- Automatic retry with manual override option
- Detailed error classification (network, conflict, validation, server, unknown)

### 2. Form Validation Patterns

#### Using Form Validation

```typescript
import { useFormValidation } from '@/hooks/useFormValidation'

const MyForm: React.FC = () => {
  const form = useFormValidation({
    initialValues: {
      name: '',
      email: '',
    },
    validate: (values) => {
      const errors: Record<string, string> = {}
      
      if (!values.name) {
        errors.name = 'Name is required'
      }
      
      if (!values.email) {
        errors.email = 'Email is required'
      } else if (!isValidEmail(values.email)) {
        errors.email = 'Invalid email'
      }
      
      return errors
    },
    onSubmit: async (values) => {
      // Handle form submission
      await apiClient.submitForm(values)
    },
  })

  return (
    <Form onSubmit={form.handleSubmit}>
      <Input
        label="Name"
        {...form.getFieldProps('name')}
        error={form.touched.name ? form.errors.name : undefined}
      />
      <Input
        label="Email"
        {...form.getFieldProps('email')}
        error={form.touched.email ? form.errors.email : undefined}
      />
      <Button type="submit" isLoading={form.isSubmitting}>
        Submit
      </Button>
    </Form>
  )
}
```

### 3. Error Recovery Modals

#### SyncErrorModal

Used for offline sync failures with automatic error classification.

```typescript
import { SyncErrorModal } from '@/components/organisms/SyncErrorModal'
import { useOfflineSync } from '@/hooks/useOfflineSync'

const MyScreen: React.FC = () => {
  const offlineSync = useOfflineSync()

  return (
    <>
      <MainContent />
      
      {offlineSync.error && (
        <SyncErrorModal
          isOpen={true}
          errorType={offlineSync.error.type}
          errorMessage={offlineSync.error.message}
          itemCount={offlineSync.error.itemCount}
          onRetry={() => offlineSync.sync()}
          onCancel={() => offlineSync.clearError()}
        />
      )}
    </>
  )
}
```

#### ConfirmModal

Generic confirmation dialog for delete, discard, etc.

```typescript
import { ConfirmModal } from '@/components/organisms/ConfirmModal'
import { useState } from 'react'

const MyScreen: React.FC = () => {
  const [showConfirm, setShowConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deletePatient()
      setShowConfirm(false)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <Button onClick={() => setShowConfirm(true)}>Delete</Button>

      <ConfirmModal
        isOpen={showConfirm}
        title="Delete Patient?"
        message="This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
      />
    </>
  )
}
```

## Design Tokens

### Colors

- **Primary**: #2563EB (Blue) - Main actions, links
- **Secondary**: #10B981 (Green) - Success, completion
- **Accent**: #F59E0B (Amber) - Warnings, attention
- **Error**: #EF4444 (Red) - Errors, destructive
- **Background**: Slate scale (50-900)

### Typography

- **H1**: 32px, font-bold
- **H2**: 28px, font-bold
- **H3**: 20px, font-semibold
- **Body**: 16px, font-normal
- **Body-lg**: 18px, font-normal
- **Caption**: 12px, font-normal

### Spacing

- Base unit: 4px
- Padding/margin: 4, 8, 12, 16, 20, 24, 32, 40, 48 (multiples of 4)

### Touch Targets

- Minimum: 44pt (11mm)
- Cards: 60pt height, 80pt width minimum
- Buttons: 44pt minimum height

## Responsive Design

- **Mobile-first approach**: Tailwind breakpoints (sm, md, lg, xl)
- **Bottom navigation**: Mobile only (hidden on sm+)
- **Touch-safe spacing**: All interactive elements 44pt+
- **Dark mode**: CSS class strategy (`dark:` prefix)

## Accessibility (WCAG 2.1 AA)

- Semantic HTML structure
- ARIA labels for screen readers
- Focus-visible states
- Color contrast ratios ≥ 4.5:1
- Keyboard navigation support
- Error messages associated with inputs

## File Structure

```
apps/web/src/
├── app/                     # Next.js app router
│   ├── (core)/             # Core app with bottom nav
│   │   ├── tours/          # Daily schedule
│   │   ├── docs/           # Documentation editor
│   │   └── patients/       # Master data
│   └── layout.tsx          # Root layout
│
├── components/
│   ├── atoms/              # Single UI elements
│   ├── molecules/          # Simple combinations
│   ├── organisms/          # Complex domain components
│   └── screens/            # Full-page screens
│
├── hooks/
│   ├── useSchedule.ts      # Daily task management
│   ├── usePatients.ts      # Patient data
│   ├── useDocumentation.ts # Care documentation
│   ├── useOfflineSync.ts   # Sync and online status
│   ├── useTourDetail.ts    # Visit management
│   └── useFormValidation.ts # Form validation pattern
│
└── lib/
    ├── api/                # API clients
    ├── offline/            # Offline sync infrastructure
    └── types/              # Type definitions
```

## Development Workflow

### Adding a New Screen

1. Create a new screen component in `components/screens/`
2. Implement with proper error boundaries
3. Add state management hooks as needed
4. Create route handler in `app/(core)/[route]/page.tsx`
5. Update navigation if needed
6. Export in `components/index.ts`

### Adding Form Validation

1. Define validation function
2. Use `useFormValidation` hook
3. Bind form fields with `getFieldProps()`
4. Display errors conditionally based on `touched`
5. Handle submission with `handleSubmit`

### Handling Sync Errors

1. Listen to `useOfflineSync().error`
2. Display `SyncErrorModal` when error is present
3. Provide retry mechanism via `sync()`
4. Clear error with `clearError()` after user dismissal

## Testing

### Component Testing
- Test with different screen sizes (mobile, tablet)
- Test dark mode
- Test error states and recovery
- Test keyboard navigation

### Offline Testing
- Use DevTools offline mode
- Queue multiple operations
- Test sync on reconnection
- Verify error recovery flow

## Performance Considerations

- Code splitting via Next.js route groups
- Lazy loading for images
- Memoization for expensive computations
- Debounced search in PatientList
- Real-time updates with minimal re-renders

## Future Enhancements (Phase 2)

- Voice input for documentation
- Photo/video attachment support
- Patient creation/editing forms
- Real-time collaboration
- Advanced search and filtering
- Reporting and analytics
- Integration with backend APIs

## Common Patterns

### Keyboard Navigation in Dropdowns

See `DocumentationEditor.tsx` for implementation of arrow keys, Enter, and Escape handling.

### Error Boundaries

Implemented in all screen components for graceful error handling with user-friendly messages.

### Responsive Button Sizing

All buttons use `44pt` minimum height with proper padding for touch interaction.

### Status Display

Badge components show current state with consistent color scheme across the app.

## Troubleshooting

### Form not validating
- Ensure validation function returns errors object
- Check that field name matches input name prop
- Verify touched state is being set on blur

### Sync errors not showing
- Check useOfflineSync hook returns error state
- Verify SyncErrorModal is rendered conditionally
- Ensure clearError is called on modal close

### Offline mode not working
- Check Service Worker registration
- Verify IndexedDB is available
- Test with DevTools offline mode

## References

- [Next.js 15 Documentation](https://nextjs.org/docs)
- [React 19 Documentation](https://react.dev)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
