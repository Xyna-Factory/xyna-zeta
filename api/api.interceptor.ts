/*
 * - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
 * Copyright 2023 Xyna GmbH, Germany
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
 */
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { ConfigService } from '@zeta/api/config.service';
import { Observable } from 'rxjs';
import { SKIP_API_INTERCEPTOR } from './api-context';

export { SKIP_API_INTERCEPTOR } from './api-context';


@Service({ autoProvided: false })
export class ApiInterceptor implements HttpInterceptor {
    private readonly configService = inject(ConfigService);

    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        if (req.responseType !== 'text' && !req.context.get(SKIP_API_INTERCEPTOR)) {
            // @ts-expect-error(TODO:)
            req = req.clone({ url: this.configService.config.zeta.url + req.url });
        }
        return next.handle(req);
    }
}
