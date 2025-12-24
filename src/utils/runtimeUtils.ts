// Utility function to format runtime from various formats to "Xh Ym" format
export const formatRuntime = (runtime: string | number | undefined): string => {
  if (!runtime) return 'N/A';
  
  // If it's already a number (minutes), convert to hours and minutes
  if (typeof runtime === 'number') {
    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;
    
    if (hours === 0) {
      return `${minutes}m`;
    } else if (minutes === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${minutes}m`;
    }
  }
  
  // If it's a string, parse it
  const runtimeStr = runtime.toString().toLowerCase();
  
  // Handle formats like "1h 55m", "2h", "120min", "90m", "115", etc.
  const hoursMatch = runtimeStr.match(/(\d+)\s*h/);
  const minsMatch = runtimeStr.match(/(\d+)\s*m/);
  
  if (hoursMatch || minsMatch) {
    const hours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
    const mins = minsMatch ? parseInt(minsMatch[1]) : 0;
    
    if (hours === 0) {
      return `${mins}m`;
    } else if (mins === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${mins}m`;
    }
  }
  
  // Handle "120min" format
  if (runtimeStr.includes('min')) {
    const minutesMatch = runtimeStr.match(/(\d+)min/);
    if (minutesMatch) {
      const totalMinutes = parseInt(minutesMatch[1]);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      
      if (hours === 0) {
        return `${minutes}m`;
      } else if (minutes === 0) {
        return `${hours}h`;
      } else {
        return `${hours}h ${minutes}m`;
      }
    }
  }
  
  // Fallback: try to extract just digits and treat as minutes
  const numMatch = runtimeStr.match(/(\d+)/);
  if (numMatch) {
    const totalMinutes = parseInt(numMatch[1]);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    if (hours === 0) {
      return `${minutes}m`;
    } else if (minutes === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${minutes}m`;
    }
  }
  
  return 'N/A';
};

// Utility function to convert runtime to total minutes for calculations
export const runtimeToMinutes = (runtime: string | number | undefined): number => {
  if (!runtime) return 0;
  
  // If it's already a number, return it
  if (typeof runtime === 'number') {
    return runtime;
  }
  
  // If it's a string, parse it
  const runtimeStr = runtime.toString().toLowerCase();
  
  // Handle formats like "1h 55m", "2h", "120min", "90m", "115", etc.
  const hoursMatch = runtimeStr.match(/(\d+)\s*h/);
  const minsMatch = runtimeStr.match(/(\d+)\s*m/);
  
  if (hoursMatch || minsMatch) {
    const hours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
    const mins = minsMatch ? parseInt(minsMatch[1]) : 0;
    return hours * 60 + mins;
  }
  
  // Handle "120min" format
  if (runtimeStr.includes('min')) {
    const minutesMatch = runtimeStr.match(/(\d+)min/);
    if (minutesMatch) {
      return parseInt(minutesMatch[1]);
    }
  }
  
  // Fallback: try to extract just digits
  const numMatch = runtimeStr.match(/(\d+)/);
  if (numMatch) {
    return parseInt(numMatch[1]);
  }
  
  return 0;
}; 

// Helper function to format runtime for storage (ensures it's in a parseable format)
export const formatRuntimeForStorage = (runtime: string | number | undefined): string | number => {
  // If it's already a number, keep it as a number (runtimeToMinutes handles numbers)
  if (typeof runtime === 'number') {
    return runtime;
  }
  
  // If it's a string and not empty, return it (runtimeToMinutes can parse it)
  if (typeof runtime === 'string' && runtime.trim() !== '') {
    return runtime;
  }
  
  // If it's missing or empty, return empty string (will be 0 in calculations)
  return '';
}; 