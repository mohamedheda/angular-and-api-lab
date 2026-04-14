using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using WebApplication1.Models;

namespace WebApplication1.Repositories;

public class GRepository<T> where T : class
{
    public NewitiContext db;
    public GRepository(NewitiContext db)
    {
        this.db = db;
    }

    public List<T> getAll()
    {
        return db.Set<T>().ToList();
    }
    public T get(int id)
    {
        if (typeof(T) == typeof(Student))
        {
            var student = db.Set<Student>().FirstOrDefault(s => s.StId == id);
            return student is null ? default! : (T)(object)student;
        }

        return db.Set<T>().Find(id)!;
    }

    public void add(T entity)
    {
        db.Set<T>().Add(entity);
        db.SaveChanges();
    }
    public void edit(T entity)
    {
        db.Set<T>().Update(entity);
        db.SaveChanges();
    }

    public void delete(int id)
    {
        if (typeof(T) == typeof(Student))
        {
            var student = db.Set<Student>().FirstOrDefault(s => s.StId == id);
            if (student != null)
            {
                db.Set<Student>().Remove(student);
                db.SaveChanges();
            }

            return;
        }

        T? entity = db.Set<T>().Find(id);
        if (entity != null)
        {
            db.Set<T>().Remove(entity);
            db.SaveChanges();
        }
    }

    }

