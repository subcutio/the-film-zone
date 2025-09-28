// Movie utility functions

/**
 * Check if a movie has been released based on its release date
 * @param releaseDate - The movie's release date (can be string or Date)
 * @returns boolean - true if movie is released, false if unreleased
 */
export const isMovieReleased = (releaseDate: string | Date | undefined): boolean => {
  if (!releaseDate) {
    // If no release date, assume it's released (for older movies)
    return true;
  }

  const today = new Date();
  const movieDate = new Date(releaseDate);
  
  // Set time to start of day for accurate comparison
  today.setHours(0, 0, 0, 0);
  movieDate.setHours(0, 0, 0, 0);
  
  return movieDate <= today;
};

/**
 * Get a human-readable release status for a movie
 * @param releaseDate - The movie's release date
 * @returns string - "Released", "Coming Soon", or "TBA"
 */
export const getReleaseStatus = (releaseDate: string | Date | undefined): string => {
  if (!releaseDate) {
    return "TBA";
  }

  const today = new Date();
  const movieDate = new Date(releaseDate);
  
  // Set time to start of day for accurate comparison
  today.setHours(0, 0, 0, 0);
  movieDate.setHours(0, 0, 0, 0);
  
  if (movieDate <= today) {
    return "Released";
  } else {
    // Calculate days until release
    const daysUntilRelease = Math.ceil((movieDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilRelease <= 30) {
      return `Coming Soon (${daysUntilRelease} days)`;
    } else {
      return "Coming Soon";
    }
  }
};

/**
 * Format release date for display
 * @param releaseDate - The movie's release date
 * @returns string - Formatted date string
 */
export const formatReleaseDate = (releaseDate: string | Date | undefined): string => {
  if (!releaseDate) {
    return "TBA";
  }

  const date = new Date(releaseDate);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};
