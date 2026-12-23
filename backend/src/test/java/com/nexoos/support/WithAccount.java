package com.nexoos.support;

import org.springframework.security.test.context.support.WithSecurityContext;
import org.springframework.test.context.TestExecutionListeners;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Autentica com uma conta real (criada se faltar), como a sessão faz: o nome é o id da conta. */
@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.TYPE, ElementType.METHOD})
@WithSecurityContext(factory = WithAccountFactory.class)
@TestExecutionListeners(listeners = WithAccountListener.class, mergeMode = TestExecutionListeners.MergeMode.MERGE_WITH_DEFAULTS)
public @interface WithAccount {
    String value() default "eduardo@exemplo.com";
}
