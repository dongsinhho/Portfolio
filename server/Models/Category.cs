using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Server.Models;

public class Category
{
    //improve id https://github.com/RobThree/IdGen?tab=readme-ov-file 
    [Key]
    public int Id { get; set; }
    public string Name { get; set; }

    [JsonIgnore]
    public ICollection<Blog> Blogs { get; set; }

    public Category() {
        Blogs = [];
    }
}
