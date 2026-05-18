import { create } from "zustand";
import { createJSONStorage, persist, StateStorage } from "zustand/middleware";
import type { TodoResponse } from "@todos/schema";
import { todoApi } from "../services/api";
import { logger } from "../utils/logger";

// Platform storage adapter (web uses localStorage)
const storageAdapter: StateStorage = {
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch (e) {
      console.warn("Storage setItem failed:", e);
    }
  },
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch (e) {
      console.warn("Storage getItem failed:", e);
      return null;
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch (e) {
      console.warn("Storage removeItem failed:", e);
    }
  },
};

export interface TodoState {
  // Data
  todos: TodoResponse[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchTodos: () => Promise<void>;
  addTodo: (title: string, description?: string) => Promise<void>;
  updateTodo: (
    id: string,
    title?: string,
    description?: string,
  ) => Promise<void>;
  toggleTodo: (id: string) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useTodoStore = create<TodoState>()(
  persist(
    (set, get) => ({
      todos: [],
      isLoading: false,
      error: null,

      fetchTodos: async () => {
        logger.debug("Fetching todos");
        set({ isLoading: true, error: null });

        try {
          const todos = await todoApi.getAll();
          logger.info(`Fetched ${todos.length} todos`);
          set({ todos, isLoading: false });
        } catch (error) {
          logger.logError("Failed to fetch todos", error);
          set({
            error:
              error instanceof Error ? error.message : "Failed to fetch todos",
            isLoading: false,
          });
        }
      },

      addTodo: async (title: string, description?: string) => {
        logger.debug("Adding todo", { title });
        set({ error: null });

        try {
          const newTodo = await todoApi.create({
            title,
            description,
            completed: false,
          });
          logger.info("Todo added", { id: newTodo.id, title: newTodo.title });
          set((state) => ({
            todos: [newTodo, ...state.todos],
          }));
        } catch (error) {
          logger.logError("Failed to add todo", error);
          set({
            error:
              error instanceof Error ? error.message : "Failed to add todo",
          });
          throw error;
        }
      },

      updateTodo: async (id: string, title?: string, description?: string) => {
        logger.debug("Updating todo", { id, title, description });
        set({ error: null });

        try {
          const updated = await todoApi.update(id, { title, description });
          logger.info("Todo updated", { id: updated.id });
          set((state) => ({
            todos: state.todos.map((t) => (t.id === id ? updated : t)),
          }));
        } catch (error) {
          logger.logError("Failed to update todo", error);
          set({
            error:
              error instanceof Error ? error.message : "Failed to update todo",
          });
          throw error;
        }
      },

      toggleTodo: async (id: string) => {
        logger.debug("Toggling todo", { id });
        set({ error: null });

        // Optimistic update
        const originalTodos = get().todos;
        set((state) => ({
          todos: state.todos.map((t) =>
            t.id === id ? { ...t, completed: !t.completed } : t,
          ),
        }));

        try {
          const updated = await todoApi.toggle(id);
          logger.info("Todo toggled", {
            id: updated.id,
            completed: updated.completed,
          });
          set((state) => ({
            todos: state.todos.map((t) => (t.id === id ? updated : t)),
          }));
        } catch (error) {
          logger.warn("Rolling back optimistic toggle", { id });
          set({ todos: originalTodos });
          logger.logError("Failed to toggle todo", error);
          set({
            error:
              error instanceof Error ? error.message : "Failed to toggle todo",
          });
          throw error;
        }
      },

      deleteTodo: async (id: string) => {
        logger.debug("Deleting todo", { id });
        set({ error: null });

        // Optimistic update
        const originalTodos = get().todos;
        set((state) => ({
          todos: state.todos.filter((t) => t.id !== id),
        }));

        try {
          await todoApi.delete(id);
          logger.info("Todo deleted", { id });
        } catch (error) {
          logger.warn("Rolling back optimistic delete", { id });
          set({ todos: originalTodos });
          logger.logError("Failed to delete todo", error);
          set({
            error:
              error instanceof Error ? error.message : "Failed to delete todo",
          });
          throw error;
        }
      },

      clearError: () => {
        logger.debug("Clearing error");
        set({ error: null });
      },
    }),
    {
      name: "todo-storage",
      storage: createJSONStorage(() => storageAdapter),
      partialize: (state) => ({
        todos: state.todos,
      }),
    },
  ),
);
