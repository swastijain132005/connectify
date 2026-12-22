
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Authentication Store
export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,

      // Login: update user and token
      login: (user, token) => {
        set({ user, token });
      },

      // Logout: clear user and token
      logout: () => {
        set({ user: null, token: null });
      },
    }),
    {
      name: "auth-storage",
    }
  )
);


// Posts Store
export const usePostStore = create((set) => ({
  posts: [],

  // Replace all posts
  setPosts: (posts) => set({ posts }),

  // Add new post at the beginning
  addPost: (post) =>
    set((state) => ({
      posts: [post, ...state.posts],
    })),
}));
    
