import { getImageUrl, IMAGE_SIZES } from './tmdbApi';

export interface CustomMovie {
  id: string;
  title: string;
  year: number;
  director: string;
  poster: string; // Now stores poster path, not full URL
  tmdbId: number;
}

// Helper function to get poster URL for a movie
export const getMoviePosterUrl = (movie: CustomMovie): string => {
  if (movie.poster && movie.poster !== '/default-poster.jpg') {
    return getImageUrl(movie.poster, IMAGE_SIZES.w500);
  }
  // Fallback to a default poster if none is available
  return 'https://via.placeholder.com/500x750/333/666?text=No+Poster';
};

export const CUSTOM_ACTION_MOVIES: CustomMovie[] = [
  { id: '1891', title: 'Star Wars: Episode V – The Empire Strikes Back', year: 1980, director: 'Irvin Kershner', poster: '/2l05cFWJACYIsyLQbb7jIt9vpfP.jpg', tmdbId: 1891 },
  { id: '85', title: 'Raiders of the Lost Ark', year: 1981, director: 'Steven Spielberg', poster: '/ceG9VzoRAVGwivFU403Wc3AqRoV.jpg', tmdbId: 85 },
  { id: '8810', title: 'Mad Max 2: The Road Warrior', year: 1981, director: 'George Miller', poster: '/7kf0WzWg0vQyPafUWxZgQKkxHq.jpg', tmdbId: 8810 },
  { id: '218', title: 'The Terminator', year: 1984, director: 'James Cameron', poster: '/qhiktkQcdeQ9uyAhxJw4k8Qh4Q.jpg', tmdbId: 218 },
  { id: '679', title: 'Aliens', year: 1986, director: 'James Cameron', poster: '/r1x5JGpyqZ8cZxhmUdU3aKNGIKg.jpg', tmdbId: 679 },
  { id: '562', title: 'Die Hard', year: 1988, director: 'John McTiernan', poster: '/yFihWxQcmqC9we9fJDw8vcCRzU.jpg', tmdbId: 562 },
  { id: '280', title: 'Terminator 2: Judgment Day', year: 1991, director: 'James Cameron', poster: '/2y4dmgWYRMYXdD1UyJVcn2HSyy4.jpg', tmdbId: 280 },
  { id: '603', title: 'The Matrix', year: 1999, director: 'Lana Wachowski', poster: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', tmdbId: 603 },
  { id: '98', title: 'Gladiator', year: 2000, director: 'Ridley Scott', poster: '/6WBIzCGMdcjOWhJvG2Tnn2qpeK0.jpg', tmdbId: 98 },
  { id: '146', title: 'Crouching Tiger, Hidden Dragon', year: 2000, director: 'Ang Lee', poster: '/4OqTH37z1uWnzu2jqP0aPq62IOP.jpg', tmdbId: 146 },
  { id: '204', title: 'The Matrix Reloaded', year: 2003, director: 'Lana Wachowski', poster: '/9t5e1VToDVVAqzT6j9V0R5URehZ.jpg', tmdbId: 204 },
  { id: '272', title: 'Batman Begins', year: 2005, director: 'Christopher Nolan', poster: '/8RW2runSEc34IwKN2D1aPcJd2QG.jpg', tmdbId: 272 },
  { id: '2503', title: 'The Bourne Ultimatum', year: 2007, director: 'Paul Greengrass', poster: '/6EDOpoVt6h8i6VXh7QqjJ9uPFhq.jpg', tmdbId: 2503 },
  { id: '155', title: 'The Dark Knight', year: 2008, director: 'Christopher Nolan', poster: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg', tmdbId: 155 },
  { id: '27205', title: 'Inception', year: 2010, director: 'Christopher Nolan', poster: '/8IB2e4r4oVhHnANbnm9O8T3iwQ8.jpg', tmdbId: 27205 },
  { id: '94329', title: 'The Raid', year: 2011, director: 'Gareth Evans', poster: '/7b19szw4qt7Ju06YuuGHurghh1c.jpg', tmdbId: 94329 },
  { id: '49026', title: 'The Dark Knight Rises', year: 2012, director: 'Christopher Nolan', poster: '/85iWdkAVOb6xqk4k0tXbCsWP5oa.jpg', tmdbId: 49026 },
  { id: '37724', title: 'Skyfall', year: 2012, director: 'Sam Mendes', poster: '/6VOGLRAzR6l2hWYLOSdUqLk3pb8.jpg', tmdbId: 37724 },
  { id: '603692', title: 'John Wick: Chapter 4', year: 2023, director: 'Chad Stahelski', poster: '/vZloFAK7NmvMGKE7VkF5UHc0MoI.jpg', tmdbId: 603692 },
  { id: '137113', title: 'Edge of Tomorrow', year: 2014, director: 'Doug Liman', poster: '/tpoVEYvm6X49mhgiSeyKzPzLizF.jpg', tmdbId: 137113 },
  { id: '76341', title: 'Mad Max: Fury Road', year: 2015, director: 'George Miller', poster: '/hA2ple9q4qnwxp3hKVNhroR2dfj.jpg', tmdbId: 76341 },
  { id: '500664', title: 'Upgrade', year: 2018, director: 'Leigh Whannell', poster: '/vSzO9Ck3wlJ5cUZodt8PQE44Pob.jpg', tmdbId: 500664 },
  { id: '449992', title: 'The Night Comes for Us', year: 2018, director: 'Timo Tjahjanto', poster: '/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg', tmdbId: 449992 },
  { id: '4141', title: 'Shoot \'Em Up', year: 2007, director: 'Michael Davis', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 4141 },
  { id: '203801', title: 'The Man from U.N.C.L.E.', year: 2015, director: 'Guy Ritchie', poster: '/5SJLwaQtsoPUSla9O1Mhqj1rDbv.jpg', tmdbId: 203801 },
  { id: '325348', title: 'Hardcore Henry', year: 2015, director: 'Ilya Naishuller', poster: '/4pRXqT7zQ2ztl8sZJ2pxcqjO3fg.jpg', tmdbId: 325348 },
  { id: '513310', title: 'Boss Level', year: 2020, director: 'Joe Carnahan', poster: '/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg', tmdbId: 513310 },
  { id: '840326', title: 'Siu', year: 2023, director: 'Unknown', poster: '/default-poster.jpg', tmdbId: 840326 },
  { id: '390043', title: 'The Hitman\'s Bodyguard', year: 2017, director: 'Patrick Hughes', poster: '/5CGjlz2vyBhW5xlu4Q9Gl3HkJ5B.jpg', tmdbId: 390043 },
  { id: '574060', title: 'Gunpowder Milkshake', year: 2021, director: 'Navot Papushado', poster: '/sNqOjbwTfoS0a5cXROhYp3jPhpd.jpg', tmdbId: 574060 }
];

export const CUSTOM_COMEDY_MOVIES: CustomMovie[] = [
  { id: '8363', title: 'Superbad', year: 2007, director: 'Greg Mottola', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 8363 },
  { id: '8699', title: 'Anchorman: The Legend of Ron Burgundy', year: 2004, director: 'Adam McKay', poster: '/5qSqSyQqXq8tkaNu1dqbi3ykUmQ.jpg', tmdbId: 8699 },
  { id: '12133', title: 'Step Brothers', year: 2008, director: 'Adam McKay', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 12133 },
  { id: '8467', title: 'Dumb and Dumber', year: 1994, director: 'Peter Farrelly', poster: '/p18F97GYAdSFVMU5ZojjXNYcSBp.jpg', tmdbId: 8467 },
  { id: '813', title: 'Airplane!', year: 1980, director: 'Jim Abrahams', poster: '/jV1FHXpMh1Bny2Vx8Wi3FyCkK6g.jpg', tmdbId: 813 },
  { id: '11031', title: 'This Is Spinal Tap', year: 1984, director: 'Rob Reiner', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 11031 },
  { id: '7446', title: 'Tropic Thunder', year: 2008, director: 'Ben Stiller', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 7446 },
  { id: '39939', title: 'Super Troopers', year: 2001, director: 'Jay Chandrasekhar', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 39939 },
  { id: '18785', title: 'The Hangover', year: 2009, director: 'Todd Phillips', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 18785 },
  { id: '4638', title: 'Hot Fuzz', year: 2007, director: 'Edgar Wright', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 4638 },
  { id: '747', title: 'Shaun of the Dead', year: 2004, director: 'Edgar Wright', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 747 },
  { id: '115', title: 'The Big Lebowski', year: 1998, director: 'Joel Coen', poster: '/p18F97GYAdSFVMU5ZojjXNYcSBp.jpg', tmdbId: 115 },
  { id: '762', title: 'Monty Python and the Holy Grail', year: 1975, director: 'Terry Gilliam', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 762 },
  { id: '11072', title: 'Blazing Saddles', year: 1974, director: 'Mel Brooks', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 11072 },
  { id: '11977', title: 'Caddyshack', year: 1980, director: 'Harold Ramis', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 11977 },
  { id: '6957', title: 'The 40 Year Old Virgin', year: 2005, director: 'Judd Apatow', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 6957 },
  { id: '19908', title: 'Zombieland', year: 2009, director: 'Ruben Fleischer', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 19908 },
  { id: '10189', title: 'Pineapple Express', year: 2008, director: 'David Gordon Green', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 10189 },
  { id: '9522', title: 'Wedding Crashers', year: 2005, director: 'David Dobkin', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 9522 },
  { id: '11635', title: 'Old School', year: 2003, director: 'Todd Phillips', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 11635 },
  { id: '46838', title: 'Tucker & Dale vs. Evil', year: 2010, director: 'Eli Craig', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 46838 },
  { id: '445571', title: 'Game Night', year: 2018, director: 'John Francis Daley', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 445571 },
  { id: '290250', title: 'The Nice Guys', year: 2016, director: 'Shane Black', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 290250 },
  { id: '64688', title: '21 Jump Street', year: 2012, director: 'Phil Lord', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 64688 },
  { id: '27581', title: 'The Other Guys', year: 2010, director: 'Adam McKay', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 27581 },
  { id: '402897', title: 'The Death of Stalin', year: 2017, director: 'Armando Iannucci', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 402897 },
  { id: '83631', title: 'What We Do in the Shadows', year: 2014, director: 'Jemaine Clement', poster: '/8i6ZDkX1NJNR9u8dQN1cJ5JVaIw.jpg', tmdbId: 83631 }
];

export const CUSTOM_ANIMATION_MOVIES: CustomMovie[] = [
  { id: '129', title: 'Spirited Away', year: 2001, director: 'Hayao Miyazaki', poster: '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg', tmdbId: 129 },
  { id: '862', title: 'Toy Story', year: 1995, director: 'John Lasseter', poster: '/uXDfjJbdP4ijW5hWSBrPrlKpxab.jpg', tmdbId: 862 },
  { id: '10193', title: 'Toy Story 3', year: 2010, director: 'Lee Unkrich', poster: '/mMltbSxmRtvdCijld9p0vQ2Riy1.jpg', tmdbId: 10193 },
  { id: '8587', title: 'The Lion King', year: 1994, director: 'Roger Allers', poster: '/bKPtXn9e4k4TyugXUOlRrHiWoAo.jpg', tmdbId: 8587 },
  { id: '12', title: 'Finding Nemo', year: 2003, director: 'Andrew Stanton', poster: '/eHuGQ10FUzKdrTz+uULFJ63YA5g.jpg', tmdbId: 12 },
  { id: '823219', title: 'Flo', year: 2023, director: 'Unknown', poster: '/default-poster.jpg', tmdbId: 823219 },
  { id: '14160', title: 'Up', year: 2009, director: 'Pete Docter', poster: '/9n5e1vToDVVAqzT6j9V0R5URehZ.jpg', tmdbId: 14160 },
  { id: '150540', title: 'Inside Out', year: 2015, director: 'Pete Docter', poster: '/aAmf4c6G9V7qI8gqZtVxLU6DKE.jpg', tmdbId: 150540 },
  { id: '354912', title: 'Coco', year: 2017, director: 'Lee Unkrich', poster: '/gGEsBPAijhVpOiFD9Vz9am30kOU.jpg', tmdbId: 354912 },
  { id: '2062', title: 'Ratatouille', year: 2007, director: 'Brad Bird', poster: '/t3vaWRPSf6WjVamjW2MElqqki6k.jpg', tmdbId: 2062 },
  { id: '1087192', title: 'How to Train Your Dragon', year: 2010, director: 'Dean DeBlois', poster: '/ygGmAO60t8GyqUo9xYeYxSZzQY.jpg', tmdbId: 1087192 },
  { id: '9806', title: 'The Incredibles', year: 2004, director: 'Brad Bird', poster: '/2LqaLgk2Z134KjJUouxi8tpn1oI.jpg', tmdbId: 9806 },
  { id: '808', title: 'Shrek', year: 2001, director: 'Andrew Adamson', poster: '/iB71vpzyF94dPxJI1kO48ryuyJP.jpg', tmdbId: 808 },
  { id: '109445', title: 'Frozen', year: 2013, director: 'Chris Buck', poster: '/kgwjIb2JDHRhNk13lmSxiCLFzDB.jpg', tmdbId: 109445 },
  { id: '269149', title: 'Zootopia', year: 2016, director: 'Byron Howard', poster: '/sM33SANp9z6rXW8Itn7NnG1OEsA.jpg', tmdbId: 269149 },
  { id: '585', title: 'Monsters, Inc.', year: 2001, director: 'Pete Docter', poster: '/sgheSKxWkqNdJj3bG8kctz0XMBq.jpg', tmdbId: 585 },
  { id: '9502', title: 'Kung Fu Panda', year: 2008, director: 'Mark Osborne', poster: '/2Paj1nufT0jlysWWOvDn8z8f5uk.jpg', tmdbId: 9502 },
  { id: '177572', title: 'Big Hero 6', year: 2014, director: 'Don Hall', poster: '/2gU0BcAQdb065fSGjYHkqFyqDsL.jpg', tmdbId: 177572 },
  { id: '277834', title: 'Moana', year: 2016, director: 'Ron Clements', poster: '/1nwRoS0Fss0C9fvyN87mnSnUoH.jpg', tmdbId: 277834 },
  { id: '137106', title: 'The Lego Movie', year: 2014, director: 'Phil Lord', poster: '/9WUSw9HlwHmFRRXOxOyUG2QTrV9.jpg', tmdbId: 137106 },
  { id: '313297', title: 'Kubo and the Two Strings', year: 2016, director: 'Travis Knight', poster: '/3sydOj6yDlYy7tlzHaOgjvPz6Dy.jpg', tmdbId: 313297 },
  { id: '812', title: 'Aladdin', year: 1992, director: 'Ron Clements', poster: '/7pdzS35kvB2yhWrFe6CHgwTFK9q.jpg', tmdbId: 812 },
  { id: '10144', title: 'The Little Mermaid', year: 1989, director: 'Ron Clements', poster: '/sDypM7MoHKqBmrro9EjFpB9bGwl.jpg', tmdbId: 10144 },
  { id: '14836', title: 'Coraline', year: 2009, director: 'Henry Selick', poster: '/4AfSymZS6sOEa24uyKQOLxgwZf.jpg', tmdbId: 14836 },
  { id: '324857', title: 'Spider-Man: Into the Spider-Verse', year: 2018, director: 'Bob Persichetti', poster: '/iiZZdoQBEYBv6id8su7ImL0oCbD.jpg', tmdbId: 324857 }
];

export const getCustomGenreMovies = (genreName: string): CustomMovie[] => {
  switch (genreName.toLowerCase()) {
    case 'action':
      return CUSTOM_ACTION_MOVIES;
    case 'comedy':
      return CUSTOM_COMEDY_MOVIES;
    case 'animation':
      return CUSTOM_ANIMATION_MOVIES;
    default:
      return [];
  }
};
