import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoviePost as MoviePostType } from '../types';
import { Stamp } from './Stamp';

interface MoviePostProps {
  post: MoviePostType;
  onLike: (postId: string) => void;
  onRetweet: (postId: string) => void;
  onReply: (postId: string) => void;
  onBookmark: (postId: string) => void;
  onShare: (postId: string) => void;
  onOpenThread?: (post: MoviePostType) => void;
  onPressMovie?: (movie: MoviePostType['movie']) => void;
}

const { width } = Dimensions.get('window');

export const MoviePost: React.FC<MoviePostProps> = ({
  post,
  onLike,
  onRetweet,
  onReply,
  onBookmark,
  onShare,
  onOpenThread,
  onPressMovie,
}) => {
  const [showSpoiler, setShowSpoiler] = useState(!post.spoiler);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= rating ? 'star' : 'star-outline'}
          size={16}
          color={i <= rating ? '#FFD700' : '#666'}
        />
      );
    }
    return stars;
  };

  return (
    <View style={styles.container}>
      {/* User Header */}
      <View style={styles.header}>
        <Image source={{ uri: post.user.avatar }} style={styles.avatar} />
        <View style={styles.userInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.displayName}>{post.user.displayName}</Text>
            {post.user.verified && (
              <Ionicons name="checkmark-circle" size={16} color="#1DA1F2" />
            )}
            <Text style={styles.username}>@{post.user.username}</Text>
            <Text style={styles.timestamp}>· {post.timestamp}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.moreButton}>
          <Ionicons name="ellipsis-horizontal" size={20} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Movie Card */}
      <TouchableOpacity activeOpacity={0.8} onPress={() => onPressMovie && onPressMovie(post.movie)}>
        <View style={styles.movieCard}>
          <Image source={{ uri: post.movie.poster }} style={styles.moviePoster} />
          <View style={styles.movieInfo}>
            <Text style={styles.movieTitle}>{post.movie.title} ({post.movie.year})</Text>
            <Text style={styles.movieDirector}>Dir. {post.movie.director}</Text>
            <Text style={styles.movieGenre}>{post.movie.genre.join(' • ')}</Text>
            <View style={styles.movieMeta}>
              <Text style={styles.movieRuntime}>{post.movie.runtime}</Text>
              <View style={styles.ratingBox}>
                <Text style={styles.movieRating}>{post.movie.rating}/10</Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Content */}
      {post.content.trim().length > 0 && (
        <View style={styles.content}>
          {post.spoiler && !showSpoiler ? (
            <TouchableOpacity
              style={styles.spoilerButton}
              onPress={() => setShowSpoiler(true)}
            >
              <Text style={styles.spoilerText}>⚠️ SPOILER ALERT - Tap to reveal</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity activeOpacity={0.7} onPress={() => onOpenThread && onOpenThread(post)}>
              <Text style={styles.postText}>{post.content}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        <View style={styles.leftActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onReply(post.id)}
          >
            <Ionicons
              name="chatbubble-outline"
              size={20}
              color="#666"
            />
            <Text style={styles.actionText}>{formatNumber(post.replies)}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onLike(post.id)}
          >
            <Ionicons
              name={post.isLiked ? "heart" : "heart-outline"}
              size={20}
              color={post.isLiked ? "#E0245E" : "#666"}
            />
            <Text style={[styles.actionText, post.isLiked && styles.activeText]}>
              {formatNumber(post.likes)}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rightActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onBookmark(post.id)}
          >
            <Ionicons
              name={post.isBookmarked ? "bookmark" : "bookmark-outline"}
              size={20}
              color={post.isBookmarked ? "#1DA1F2" : "#666"}
            />
            <Text style={[styles.actionText, post.isBookmarked && styles.activeText]}>
              {formatNumber(post.bookmarks)}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onShare(post.id)}
          >
            <Ionicons name="share-outline" size={20} color="#666" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000',
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  displayName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginRight: 4,
  },
  username: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  timestamp: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  moreButton: {
    padding: 4,
  },
  movieCard: {
    flexDirection: 'row',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  moviePoster: {
    width: 60,
    height: 90,
    borderRadius: 8,
    marginRight: 12,
  },
  movieInfo: {
    flex: 1,
  },
  movieTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  movieDirector: {
    fontSize: 14,
    color: '#999',
    marginBottom: 2,
  },
  movieGenre: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  movieMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  movieRuntime: {
    fontSize: 12,
    color: '#666',
  },
  ratingBox: {
    borderWidth: 1,
    borderColor: '#666',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  movieRating: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    marginBottom: 12,
  },
  spoilerButton: {
    backgroundColor: '#FF4444',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  spoilerText: {
    color: '#fff',
    fontWeight: '600',
  },
  postText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  activeText: {
    color: '#1DA1F2',
  },
}); 