"use client";

import { createContext, ReactNode, useContext, useEffect, useMemo, useRef } from "react";

export type HeaderAction = {
    label: string;
    onClick: () => void;
    disabled?: boolean;
};

type Ctx = {
    actionRef: React.MutableRefObject<HeaderAction | null>;
    setAction: (action: HeaderAction | null) => void;
};

const noopCtx: Ctx = {
    actionRef: { current: null } as React.MutableRefObject<HeaderAction | null>,
    setAction: () => {},
};

const HeaderActionContext = createContext<Ctx | null>(noopCtx);

export function HeaderActionProvider(props: { children: ReactNode }) {
    const actionRef = useRef<HeaderAction | null>(null);

    const value = useMemo<Ctx>(() => {
        return {
            actionRef,
            setAction: (action) => {
                actionRef.current = action;
            },
        };
    }, []);

    return <HeaderActionContext.Provider value={value}>{props.children}</HeaderActionContext.Provider>;
}

export function useHeaderActionContext() {
    const ctx = useContext(HeaderActionContext);
    return ctx || noopCtx;
}

export function useHeaderAction(action: HeaderAction | null) {
    const { setAction } = useHeaderActionContext();
    useEffect(() => {
        setAction(action);
        return () => setAction(null);
    }, [setAction, action]);
}

