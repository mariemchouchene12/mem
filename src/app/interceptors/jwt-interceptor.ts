import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
 const auth = inject(AuthService);
  const token = auth.getToken();

  const isAuthEndpoint =
    req.url.includes('/login') ||
    req.url.includes('/register');

  console.log('TOKEN =', token);
  console.log('URL =', req.url);
  console.log('isAuthEndpoint =', isAuthEndpoint);

  if (token && !isAuthEndpoint) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log('Authorization header added');
  } else {
    console.log('Authorization header NOT added');
  }

  return next(req);
};
