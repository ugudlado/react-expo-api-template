/**
 * Custom Hooks for TodoStore
 *
 * Screen-specific hooks bundle related selectors for convenience
 * while maintaining granular Zustand reactivity.
 */

import { useMemo } from 'react';
import { useTodoStore } from './todoStore';
import {
  selectTodos,
  selectIsLoading,
  selectError,
  selectFetchTodos,
  selectAddTodo,
  selectUpdateTodo,
  selectToggleTodo,
  selectDeleteTodo,
  selectClearError,
  selectTodoById,
} from './selectors';

/**
 * Hook for the main todo list screen.
 * Bundles all state and actions needed to display and manage todos.
 */
export function useTodoListState() {
  const todos = useTodoStore(selectTodos);
  const isLoading = useTodoStore(selectIsLoading);
  const error = useTodoStore(selectError);
  const fetchTodos = useTodoStore(selectFetchTodos);
  const addTodo = useTodoStore(selectAddTodo);
  const updateTodo = useTodoStore(selectUpdateTodo);
  const toggleTodo = useTodoStore(selectToggleTodo);
  const deleteTodo = useTodoStore(selectDeleteTodo);
  const clearError = useTodoStore(selectClearError);

  return {
    todos,
    isLoading,
    error,
    fetchTodos,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    clearError,
  };
}

/**
 * Hook to subscribe to a single todo by ID.
 * Only re-renders when the specific todo changes.
 */
export function useTodo(todoId: string | undefined) {
  const selector = useMemo(() => selectTodoById(todoId), [todoId]);
  return useTodoStore(selector);
}
