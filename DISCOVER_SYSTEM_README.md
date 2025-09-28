# 🎬 Admin-Controlled Discover Tab System

## Overview
The Discover tab has been transformed into a fully customizable, admin-controlled system where you can easily manage and curate movie lists and categories.

## 📁 Files

### Configuration
- **`src/config/discoverCategories.ts`** - Main configuration file where you define all categories
- **`src/components/DiscoverCategories.tsx`** - Component that renders the categories

### Integration
- **`src/screens/FeedScreen.tsx`** - Updated to use the new DiscoverCategories component

## 🎯 How to Manage Content

### 1. Edit Categories
Open `src/config/discoverCategories.ts` and modify the `DISCOVER_CATEGORIES` array:

```typescript
export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  {
    id: 'staff-picks',
    title: 'Staff Picks',
    description: 'Our team\'s favorite international films',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '660120', // The Worst Person in the World
      '46738',  // Incendies
      // ... add more movie IDs
    ],
    priority: 1,
    isActive: true
  },
  // ... add more categories
];
```

### 2. Category Types

#### **Curated Lists** (`type: 'curated'`)
- **Purpose**: Hand-picked movies by specific TMDB IDs
- **Use Case**: Staff picks, themed collections, classics
- **Example**: Film School Essentials, Dark Nights

#### **Genre-Based** (`type: 'genre'`)
- **Purpose**: Movies from specific TMDB genres
- **Use Case**: Action, Drama, Horror, etc.
- **Example**: Action Classics, Drama Masterpieces

#### **Theme-Based** (`type: 'theme'`)
- **Purpose**: Movies filtered by criteria (rating, year, etc.)
- **Use Case**: Coming Soon, Hidden Gems, Critically Acclaimed
- **Example**: Upcoming releases, underrated films

### 3. Layout Options

#### **Horizontal** (`layout: 'horizontal'`)
- Traditional horizontal scrolling list
- Best for: Most categories

#### **Grid** (`layout: 'grid'`)
- 2-column grid layout
- Best for: Hidden Gems, collections with more movies

#### **Masonry** (`layout: 'masonry'`)
- Pinterest-style layout
- Best for: Visual collections

#### **Hero** (`layout: 'hero'`)
- Large featured movie + smaller grid
- Best for: Featured collections

### 4. Priority System
- **Lower numbers = Higher priority** (displayed first)
- **Range**: 1-100 (1 = top of page, 100 = bottom)

### 5. Active/Inactive Categories
- **`isActive: true`** - Category is displayed
- **`isActive: false`** - Category is hidden

## 🛠️ Helper Functions

### Get Active Categories
```typescript
import { getActiveCategories } from '../config/discoverCategories';
const activeCategories = getActiveCategories();
```

### Update Category
```typescript
import { updateCategory } from '../config/discoverCategories';
updateCategory('staff-picks', { 
  title: 'New Staff Picks',
  movieIds: ['new-movie-id-1', 'new-movie-id-2']
});
```

### Add New Category
```typescript
import { addCategory } from '../config/discoverCategories';
addCategory({
  id: 'new-category',
  title: 'New Category',
  type: 'curated',
  layout: 'horizontal',
  movieIds: ['movie-id-1', 'movie-id-2'],
  priority: 5,
  isActive: true
});
```

### Remove Category
```typescript
import { removeCategory } from '../config/discoverCategories';
removeCategory('category-id');
```

## 📋 Current Categories

1. **Staff Picks** (Priority: 1)
   - International cinema selection
   - Curated list

2. **Film School: Essentials** (Priority: 2)
   - Essential films every cinephile should see
   - Curated list

3. **Dark Nights** (Priority: 3)
   - Psychological thrillers
   - Curated list

4. **Coming Soon** (Priority: 4)
   - Upcoming releases
   - Theme-based

5. **Critically Acclaimed** (Priority: 5)
   - High-rated films
   - Theme-based

6. **Hidden Gems** (Priority: 6)
   - Underrated films
   - Theme-based, Grid layout

7. **Action Classics** (Priority: 7)
   - Best action films of 2010s
   - Genre-based

8. **Indie Darlings** (Priority: 8)
   - Independent cinema
   - Theme-based, Masonry layout

## 🎨 Customization Examples

### Add a New Curated List
```typescript
{
  id: 'sci-fi-classics',
  title: 'Sci-Fi Classics',
  description: 'Essential science fiction films',
  type: 'curated',
  layout: 'horizontal',
  movieIds: [
    '62',    // 2001: A Space Odyssey
    '1891',  // The Empire Strikes Back
    '1892',  // Star Wars
    '1893',  // Return of the Jedi
    '1894',  // The Matrix
    '1895'   // Blade Runner
  ],
  priority: 9,
  isActive: true
}
```

### Add a Genre-Based Category
```typescript
{
  id: 'comedy-gold',
  title: 'Comedy Gold',
  description: 'The funniest films ever made',
  type: 'genre',
  layout: 'horizontal',
  genreId: 35, // Comedy genre ID
  filters: {
    voteAverageMin: 7.5,
    voteCountMin: 1000,
    sortBy: 'vote_average.desc'
  },
  maxMovies: 6,
  priority: 10,
  isActive: true
}
```

### Add a Theme-Based Category
```typescript
{
  id: '90s-nostalgia',
  title: '90s Nostalgia',
  description: 'Iconic films from the 1990s',
  type: 'theme',
  layout: 'grid',
  filters: {
    voteAverageMin: 7.0,
    voteCountMin: 500,
    releaseDateMin: '1990-01-01',
    releaseDateMax: '1999-12-31',
    sortBy: 'popularity.desc'
  },
  maxMovies: 8,
  priority: 11,
  isActive: true
}
```

## 🔄 Migration from Old System

The old genre-based system has been replaced. The following categories were migrated:

- **Staff Picks** → Maintained as curated list
- **Film School: Essentials** → Maintained as curated list  
- **Dark Nights** → Maintained as curated list
- **Action** → Converted to "Action Classics" with 2010-2020 filter
- **Other genres** → Can be recreated as needed

## 🚀 Benefits

1. **Easy Management**: Edit one file to change all content
2. **Flexible Layouts**: Multiple display options
3. **Priority Control**: Control the order of categories
4. **Active/Inactive**: Hide categories without deleting
5. **Type Safety**: Full TypeScript support
6. **Performance**: Efficient loading and caching
7. **Scalability**: Easy to add new categories

## 📝 Notes

- **TMDB Movie IDs**: Use the numeric IDs from TMDB (e.g., '15' for Citizen Kane)
- **Genre IDs**: Use TMDB genre IDs (e.g., 28 for Action, 35 for Comedy)
- **Priority**: Lower numbers appear first on the page
- **Layouts**: Choose based on content type and visual preference
- **Filters**: Available for genre and theme-based categories
