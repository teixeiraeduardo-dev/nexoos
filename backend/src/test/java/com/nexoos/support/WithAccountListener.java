package com.nexoos.support;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.security.test.context.TestSecurityContextHolder;
import org.springframework.test.context.TestContext;
import org.springframework.test.context.support.AbstractTestExecutionListener;

/**
 * O dono dos registros é lido quando a sessão do Hibernate abre. Em testes @Transactional ela abre
 * antes da autenticação do Spring Security; este listener autentica antes da transação.
 */
public class WithAccountListener extends AbstractTestExecutionListener {

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 100;
    }

    @Override
    public void beforeTestMethod(TestContext testContext) {
        WithAccount account = AnnotatedElementUtils.findMergedAnnotation(testContext.getTestMethod(), WithAccount.class);
        if (account == null) account = AnnotatedElementUtils.findMergedAnnotation(testContext.getTestClass(), WithAccount.class);
        if (account == null) return;
        WithAccountFactory factory = testContext.getApplicationContext().getAutowireCapableBeanFactory()
                .createBean(WithAccountFactory.class);
        TestSecurityContextHolder.setContext(factory.createSecurityContext(account));
    }

    @Override
    public void afterTestMethod(TestContext testContext) {
        TestSecurityContextHolder.clearContext();
    }
}
