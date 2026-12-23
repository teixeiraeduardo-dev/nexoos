package com.nexoos.config;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import org.hibernate.annotations.TenantId;
import org.springframework.data.jpa.repository.support.JpaEntityInformation;
import org.springframework.data.jpa.repository.support.SimpleJpaRepository;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Base de todos os repositórios. O Hibernate aplica o dono (@TenantId) às consultas,
 * mas não a {@code em.find}; por isso a busca por id passa por JPQL nas entidades com dono.
 */
public class OwnedRepository<T, ID> extends SimpleJpaRepository<T, ID> {

    private final JpaEntityInformation<T, ?> info;
    private final EntityManager em;
    private final boolean owned;

    public OwnedRepository(JpaEntityInformation<T, ?> info, EntityManager em) {
        super(info, em);
        this.info = info;
        this.em = em;
        this.owned = hasOwner(info.getJavaType());
    }

    static boolean hasOwner(Class<?> type) {
        for (Class<?> current = type; current != null; current = current.getSuperclass()) {
            for (Field field : current.getDeclaredFields()) {
                if (field.isAnnotationPresent(TenantId.class)) return true;
            }
        }
        return false;
    }

    private String byIds(String condition) {
        return "select e from " + info.getEntityName() + " e where e." + info.getIdAttribute().getName() + condition;
    }

    @Override
    public Optional<T> findById(ID id) {
        if (!owned) return super.findById(id);
        if (id == null) throw new IllegalArgumentException("O id não pode ser nulo.");
        return em.createQuery(byIds(" = :id"), info.getJavaType()).setParameter("id", id)
                .getResultStream().findFirst();
    }

    @Override
    public boolean existsById(ID id) {
        return owned ? findById(id).isPresent() : super.existsById(id);
    }

    @Override
    public List<T> findAllById(Iterable<ID> ids) {
        if (!owned) return super.findAllById(ids);
        List<ID> list = new ArrayList<>();
        ids.forEach(list::add);
        if (list.isEmpty()) return List.of();
        return em.createQuery(byIds(" in :ids"), info.getJavaType()).setParameter("ids", list).getResultList();
    }

    @Override
    public T getReferenceById(ID id) {
        if (!owned) return super.getReferenceById(id);
        return findById(id).orElseThrow(() -> new EntityNotFoundException("Registro não encontrado."));
    }

    @Override
    public void deleteById(ID id) {
        if (!owned) {
            super.deleteById(id);
            return;
        }
        findById(id).ifPresent(this::delete);
    }
}
