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
import { AfterViewInit, Directive, ElementRef, OnDestroy, inject } from '@angular/core';


/**
 * Unwraps that DOM element with this directive attached to it
 */
@Directive({ selector: '[xc-unwrap]' })
export class XcUnwrapDirective implements AfterViewInit, OnDestroy {
    protected readonly element = inject(ElementRef);

    // Remember all unwrapped children and their new parent element
    private unwrappedChildren: Element[] = [];
    private parent: HTMLElement | null = null;


    ngAfterViewInit() {
        if (this.element.nativeElement as Node) {
            this.unwrap(this.element.nativeElement);
        }
    }


    /*
    * Prevents that the unwrapped children remain in the DOM after the directive is removed and would be duplicated as soon
    * as the directive is re-applied (e.g. when the hidden field of xc-definition-proxy toggles between false and true).
    */
    ngOnDestroy() {
        if (this.unwrappedChildren.length > 0) {
            this.unwrappedChildren.forEach(child => {
                this.parent?.removeChild(child);
            });
        }
    }


    /**
     * Unwraps the element's children and appends them to the parent element.
     * Returns the unwrapped children.
     */
    protected unwrap(element: Element): Element[] {
        this.parent = element.parentElement;
        this.unwrappedChildren = Array.from(element.children ?? []);

        this.unwrappedChildren.forEach(child =>
            this.parent?.appendChild(child)
        );

        this.parent?.removeChild(element);
        return this.unwrappedChildren;
    }
}
