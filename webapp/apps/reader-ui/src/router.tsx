import { createRouter, createRoute, createRootRouteWithContext } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import { Dashboard } from './app/dashboard';

export type RouterContext = {
  queryClient: QueryClient;
};

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: (props) => props.children,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Dashboard,
});

const routeTree = rootRoute.addChildren([indexRoute]);

export const buildRouter = (context: RouterContext) =>
  createRouter({
    routeTree,
    context,
  });

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof buildRouter>;
  }
}
