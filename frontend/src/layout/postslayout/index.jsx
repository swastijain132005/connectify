

  
import { useEffect, useState } from "react";
import { useAuthStore, usePostStore } from "@/counterstore";
import styles from "./style.module.css";
import axiosClient from "@/config/axios";
import CommentModal from "@/layout/commentlayout";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export default function PostsFeed() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);

  const posts = usePostStore((state) => state.posts);
  const setPosts = usePostStore((state) => state.setPosts);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState({});
  const [openModal, setOpenModal] = useState(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);

  // Get current logged-in user's ID
  const currentUserId = user?._id || user?.id;

  /* ---------------- Fetch Posts ---------------- */

  const fetchPosts = async (reset = false) => {
    if (!user || !token || loading || (!hasNextPage && !reset)) return;

    setLoading(true);
    setError("");

    try {
      const res = await axiosClient.get(
        `/getPosts?page=${reset ? 1 : page}&limit=5`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const newPosts = Array.isArray(res.data.posts)
        ? res.data.posts
        : [];

      if (reset) {
        setPosts(newPosts);
        setPage(2);
      } else {
        setPosts([...posts, ...newPosts]);
        setPage((prev) => prev + 1);
      }

      setHasNextPage(res.data.hasNextPage);

    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch posts"
      );
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Reset on login change ---------------- */

  useEffect(() => {
    if (!user || !token) return;

    setPage(1);
    setHasNextPage(true);
    fetchPosts(true);
  }, [user, token]);

  /* ---------------- Check if current user liked post ---------------- */

  const isPostLiked = (post) => {
    return post.likedBy?.some(
      (id) => String(id?._id || id) === String(currentUserId)
    ) || false;
  };

  /* ---------------- Like / Unlike ---------------- */

  const handleLike = async (post) => {
    const postId = post._id;
    const isLiked = isPostLiked(post);

    // Prevent repeated clicks while request is running
    if (actionLoading[postId]) return;

    setActionLoading((prev) => ({
      ...prev,
      [postId]: true,
    }));

    try {
      const endpoint = isLiked
        ? "/decrementLikes"
        : "/incrementLikes";

      const res = await axiosClient.post(
        endpoint,
        { id: postId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update the post using the backend response
      setPosts(
        posts.map((p) =>
          p._id === postId ? res.data.post : p
        )
      );

    } catch (err) {
      console.error(
        "Like error:",
        err.response?.data || err.message
      );
    } finally {
      setActionLoading((prev) => ({
        ...prev,
        [postId]: false,
      }));
    }
  };

  /* ---------------- Add Comment ---------------- */

  const handleCommentAdded = (postId, newComment) => {
    setPosts(
      posts.map((p) =>
        p._id === postId
          ? {
              ...p,
              comments: [...(p.comments || []), newComment],
            }
          : p
      )
    );
  };

  /* ---------------- UI ---------------- */

  if (loading && posts.length === 0) {
    return <p className={styles.status}>Loading posts...</p>;
  }

  if (error) {
    return <p className={styles.status}>Error: {error}</p>;
  }

  if (!posts.length) {
    return <p className={styles.status}>No posts yet</p>;
  }

  return (
    <div className={styles.postsFeed}>
      {posts.map((post) => {
        const isLiked = isPostLiked(post);

        return (
          <div key={post._id} className={styles.postCard}>

            <div className={styles.postHeader}>
              <img
                src={
                  post.userid?.profilepicture
                    ? `${BACKEND_URL}${post.userid.profilepicture}`
                    : "/default-avatar.png"
                }
                className={styles.profilePic}
                alt="Profile"
              />

              <div>
                <h4>{post.userid?.name}</h4>
                <p>{new Date(post.createdAt).toLocaleString()}</p>
              </div>
            </div>

            {post.media && (
              <img
                src={
                  post.media.startsWith("http")
                    ? post.media
                    : `${BACKEND_URL}${post.media}`
                }
                className={styles.postImage}
                alt="Post"
              />
            )}

            <p>{post.body}</p>

            <div className={styles.footerRow}>

              <button
                onClick={() => handleLike(post)}
                disabled={actionLoading[post._id]}
              >
                {isLiked ? "❤️ Liked" : "🤍 Like"}
                {" "}
                {post.likes ?? 0}
              </button>

              <button
                onClick={() => setOpenModal(post._id)}
              >
                💬 {post.comments?.length || 0}
              </button>

            </div>

            {openModal === post._id && (
              <CommentModal
                postId={post._id}
                onClose={() => setOpenModal(null)}
                onCommentAdded={(newComment) =>
                  handleCommentAdded(post._id, newComment)
                }
              />
            )}

          </div>
        );
      })}

      {hasNextPage && (
        <button
          className={styles.loadMore}
          onClick={() => fetchPosts()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Load More"}
        </button>
      )}

    </div>
  );
}
